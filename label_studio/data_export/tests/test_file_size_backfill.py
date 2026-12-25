import hashlib
import importlib
import io
import logging
from unittest import mock

import pytest
from core.models import AsyncMigrationStatus
from data_export.api import async_convert
from data_export.models import ConvertedFormat, Export
from data_import.models import FileUpload
from data_import.serializers import FileUploadSerializer
from data_import.uploader import create_file_upload
from django.core.files.base import ContentFile
from django.core.files.uploadedfile import SimpleUploadedFile
from projects.tests.factories import ProjectFactory

upload_migration = importlib.import_module('data_import.migrations.0003_fileupload_file_size')
export_migration = importlib.import_module('data_export.migrations.0012_convertedformat_file_size_export_file_size')

pytestmark = pytest.mark.django_db


def test_file_size_backfills_accessible_files_and_continues_after_missing_files(caplog):
    project = ProjectFactory()
    upload_ok = FileUpload.objects.create(user=project.created_by, project=project)
    upload_ok.file.save('ok.txt', ContentFile(b'12345'), save=True)

    upload_missing = FileUpload.objects.create(user=project.created_by, project=project)
    FileUpload.objects.filter(pk=upload_missing.pk).update(file='t08-backfill-missing.txt', file_size=99)

    export = Export.objects.create(project=project, created_by=project.created_by)
    Export.objects.filter(pk=export.pk).update(file='t08-backfill-export-missing.json', file_size=77)

    converted = ConvertedFormat.objects.create(export=export, project=project, export_type='CSV')
    converted.file.save('ok.csv', ContentFile(b'a,b\n1,2\n'), save=True)

    existing_status_ids = set(AsyncMigrationStatus.objects.values_list('pk', flat=True))
    with caplog.at_level(logging.WARNING):
        upload_migration.backfill_file_sizes('default')
        export_migration.backfill_file_sizes('default')

    upload_ok.refresh_from_db()
    upload_missing.refresh_from_db()
    export.refresh_from_db()
    converted.refresh_from_db()
    assert upload_ok.file_size == 5
    assert upload_missing.file_size == 0
    assert export.file_size == 0
    assert converted.file_size == 8
    assert 'FileUpload' in caplog.text and 'Export' in caplog.text
    assert upload_missing.file.name not in caplog.text

    assert AsyncMigrationStatus.objects.filter(
        pk__in=set(AsyncMigrationStatus.objects.values_list('pk', flat=True)) - existing_status_ids,
        name__in=[upload_migration.migration_name, export_migration.migration_name],
        status=AsyncMigrationStatus.STATUS_FINISHED,
    ).count() == 2


def test_forwards_enqueue_backfill_through_sync_or_async_helper():
    schema_editor = mock.Mock()
    schema_editor.connection.alias = 'default'
    with mock.patch.object(upload_migration, 'start_job_async_or_sync') as enqueue_upload:
        upload_migration.forwards(None, schema_editor)
        enqueue_upload.assert_called_once_with(upload_migration.backfill_file_sizes, 'default')
    with mock.patch.object(export_migration, 'start_job_async_or_sync') as enqueue_export:
        export_migration.forwards(None, schema_editor)
        enqueue_export.assert_called_once_with(export_migration.backfill_file_sizes, 'default')


def test_backfill_marks_status_error_when_storage_iteration_fails():
    with mock.patch.object(upload_migration, 'iterate_queryset', side_effect=RuntimeError('queue failed')):
        with pytest.raises(RuntimeError, match='queue failed'):
            upload_migration.backfill_file_sizes('default')
    assert AsyncMigrationStatus.objects.filter(
        name=upload_migration.migration_name,
        status=AsyncMigrationStatus.STATUS_ERROR,
        meta={'error': 'RuntimeError'},
    ).exists()


def test_create_file_upload_records_bytes_and_preserves_serializer_size():
    project = ProjectFactory()
    content = b'{"data": "example"}'
    upload = create_file_upload(project.created_by, project, SimpleUploadedFile('sample.json', content))
    assert upload.file_size == len(content)
    assert upload.file.size == len(content)
    assert FileUploadSerializer(upload).data['size'] == len(content)


def test_create_file_upload_records_sanitized_svg_size(settings):
    settings.SVG_SECURITY_CLEANUP = True
    project = ProjectFactory()
    dirty = b'<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><circle r="4"/></svg>'
    upload = create_file_upload(project.created_by, project, SimpleUploadedFile('shape.svg', dirty))
    stored = upload.file.read()
    assert b'<script' not in stored
    assert upload.file_size == len(stored)


def test_export_save_file_persists_written_size():
    project = ProjectFactory()
    export = Export.objects.create(project=project, created_by=project.created_by)
    content = b'[{"id": 1, "annotations": []}]\n'
    md5 = hashlib.md5(content).hexdigest()

    export.save_file(io.BytesIO(content), md5)

    export.refresh_from_db()
    assert export.file_size == len(content)
    assert export.file.size == len(content)


def test_async_convert_persists_converted_file_size(tmp_path):
    project = ProjectFactory()
    export = Export.objects.create(project=project, created_by=project.created_by)
    converted = ConvertedFormat.objects.create(
        project=project, export=export, export_type='CSV', status=ConvertedFormat.Status.CREATED
    )
    content = b'text,label\nhello,1\n'
    csv_path = tmp_path / 'converted.csv'
    csv_path.write_bytes(content)

    with open(csv_path, 'rb') as handle, mock.patch.object(Export, 'convert_file', return_value=handle):
        async_convert(converted.id, 'CSV', project, hostname='http://localhost')

    converted.refresh_from_db()
    assert converted.status == ConvertedFormat.Status.COMPLETED
    assert converted.file_size == len(content)
    assert converted.file.size == len(content)
