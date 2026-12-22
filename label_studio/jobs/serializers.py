"""Serializers for async job creation, retry and output."""

import logging

from jobs.constants import Status
from jobs.models import AsyncJob
from jobs.registry import get_job_type
from jobs.state_machine import allowed_actions, progress_percent
from rest_framework import serializers

logger = logging.getLogger(__name__)


def build_result_url(job):
    if job.status != Status.COMPLETED.value:
        return None
    spec = get_job_type(job.job_type)
    if spec is None or spec.result_url is None:
        return None
    try:
        url = spec.result_url(job)
    except Exception:
        logger.warning('Failed to build result url for job %s', job.pk, exc_info=True)
        return None
    return url or None


class JobCreateSerializer(serializers.Serializer):
    job_type = serializers.CharField(max_length=64)
    name = serializers.CharField(max_length=255, required=False, allow_blank=True, allow_null=True, default='')
    payload = serializers.JSONField(required=False, default=dict)
    project = serializers.IntegerField(required=False, allow_null=True, default=None)


class JobRetrySerializer(serializers.Serializer):
    scope = serializers.ChoiceField(choices=['incomplete', 'failed_only'], required=False, default='incomplete')


class AsyncJobSerializer(serializers.ModelSerializer):
    organization_id = serializers.IntegerField(read_only=True)
    project = serializers.IntegerField(source='project_id', read_only=True, allow_null=True)
    created_by = serializers.IntegerField(source='created_by_id', read_only=True, allow_null=True)
    progress_percent = serializers.SerializerMethodField()
    result_url = serializers.SerializerMethodField()
    allowed_actions = serializers.SerializerMethodField()

    class Meta:
        model = AsyncJob
        fields = [
            'id',
            'organization_id',
            'project',
            'job_type',
            'name',
            'status',
            'execution_mode',
            'pause_requested',
            'cancel_requested',
            'total_count',
            'processed_count',
            'succeeded_count',
            'failed_count',
            'progress_percent',
            'error',
            'result_url',
            'allowed_actions',
            'created_by',
            'created_at',
            'started_at',
            'updated_at',
            'finished_at',
        ]
        read_only_fields = fields

    def get_progress_percent(self, obj):
        return progress_percent(obj.total_count, obj.processed_count, obj.status)

    def get_result_url(self, obj):
        return build_result_url(obj)

    def get_allowed_actions(self, obj):
        return allowed_actions(
            obj.status,
            obj.execution_mode,
            has_result_url=build_result_url(obj) is not None,
            failed_count=obj.failed_count,
        )
