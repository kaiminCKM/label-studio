from datetime import timedelta
from unittest.mock import patch

from data_export.models import ConvertedFormat, Export
from data_import.models import FileUpload
from django.core.files.base import ContentFile
from django.test import TestCase, override_settings
from django.urls import reverse
from django.utils import timezone
from django.utils.http import urlencode
from organizations.models import OrganizationMember
from organizations.tests.factories import OrganizationFactory
from projects.api import ProjectListAPI
from projects.models import Project, ProjectManager, ProjectQuerySetWithFSM
from projects.tests.factories import ProjectFactory
from rbac.tests.helpers import make_member_with_role
from rest_framework.test import APIClient, APIRequestFactory, APITestCase, force_authenticate
from tasks.models import Task
from tasks.tests.factories import AnnotationFactory, PredictionFactory, TaskFactory
from users.tests.factories import UserFactory


class TestProjectListAPI(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.matching_project = ProjectFactory(title='Needle Project')
        cls.user = cls.matching_project.created_by
        cls.other_project = ProjectFactory(
            title='Unrelated Project',
            organization=cls.matching_project.organization,
            created_by=cls.user,
        )

    def setUp(self):
        self.client.force_authenticate(user=self.user)

    def get_view_queryset(self, **params):
        request = APIRequestFactory().get(reverse('projects:api:project-list'), params)
        force_authenticate(request, user=self.user)
        view = ProjectListAPI()
        view.request = view.initialize_request(request)
        view.args = ()
        view.kwargs = {}
        return view.get_queryset()

    def test_search_filters_projects_by_title(self):
        """The project list search parameter returns only projects whose title matches."""
        response = self.client.get(reverse('projects:api:project-list'), {'search': 'needle'})

        assert response.status_code == 200
        assert [project['id'] for project in response.json()['results']] == [self.matching_project.id]

    def test_fields_returns_sparse_project_shape(self):
        """The project list fields parameter limits each serialized project to the requested fields."""
        response = self.client.get(reverse('projects:api:project-list'), {'fields': 'id,title'})

        assert response.status_code == 200
        assert response.json()['results']
        assert all(set(project) == {'id', 'title'} for project in response.json()['results'])

    def test_fields_with_whitespace_matches_enrichment_skips(self):
        """Whitespace around fields tokens must not desync serializer flex-fields vs enrichment gating."""
        with (
            override_settings(FSM_ENABLED=True),
            patch(
                'projects.api.ProjectManager.with_counts_annotate',
                wraps=ProjectManager.with_counts_annotate,
            ) as with_counts,
            patch.object(
                ProjectQuerySetWithFSM,
                'with_state',
                autospec=True,
                side_effect=ProjectQuerySetWithFSM.with_state,
            ) as with_state,
        ):
            queryset = self.get_view_queryset(fields='id, title')
            response = self.client.get(reverse('projects:api:project-list'), {'fields': 'id, title'})

        with_counts.assert_not_called()
        with_state.assert_not_called()
        assert queryset._prefetch_related_lookups == ()
        assert response.status_code == 200
        assert response.json()['results']
        assert all(set(project) == {'id', 'title'} for project in response.json()['results'])

    def test_sparse_fields_skip_counts_state_and_related_prefetches(self):
        """The picker shape avoids unrelated list enrichment work."""
        with (
            override_settings(FSM_ENABLED=True),
            patch(
                'projects.api.ProjectManager.with_counts_annotate',
                wraps=ProjectManager.with_counts_annotate,
            ) as with_counts,
            patch.object(
                ProjectQuerySetWithFSM,
                'with_state',
                autospec=True,
                side_effect=ProjectQuerySetWithFSM.with_state,
            ) as with_state,
        ):
            queryset = self.get_view_queryset(fields='id,title', search='needle')

        with_counts.assert_not_called()
        with_state.assert_not_called()
        assert queryset._prefetch_related_lookups == ()

    def test_default_fields_preserve_project_list_enrichment(self):
        """The normal project list keeps its existing counts, state, and related prefetches."""
        with (
            override_settings(FSM_ENABLED=True),
            patch(
                'projects.api.ProjectManager.with_counts_annotate',
                wraps=ProjectManager.with_counts_annotate,
            ) as with_counts,
            patch.object(
                ProjectQuerySetWithFSM,
                'with_state',
                autospec=True,
                side_effect=ProjectQuerySetWithFSM.with_state,
            ) as with_state,
        ):
            queryset = self.get_view_queryset()

        with_counts.assert_called_once()
        with_state.assert_called_once()
        assert queryset._prefetch_related_lookups == ('members', 'created_by')


class TestProjectCountsListAPI(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.project_1 = ProjectFactory()
        cls.project_2 = ProjectFactory(organization=cls.project_1.organization)
        Task.objects.create(project=cls.project_1, data={'text': 'Task 1'})
        Task.objects.create(project=cls.project_1, data={'text': 'Task 2'})
        Task.objects.create(project=cls.project_2, data={'text': 'Task 3'})

    def get_url(self, **params):
        return f'{reverse("projects:api:project-counts-list")}?{urlencode(params)}'

    def test_get_counts(self):
        client = APIClient()
        client.force_authenticate(user=self.project_1.created_by)
        response = client.get(self.get_url(include='id,task_number,finished_task_number,total_predictions_number'))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['count'], 2)
        expected = [
            {
                'id': self.project_1.id,
                'task_number': 2,
                'finished_task_number': 0,
                'total_predictions_number': 0,
            },
            {
                'id': self.project_2.id,
                'task_number': 1,
                'finished_task_number': 0,
                'total_predictions_number': 0,
            },
        ]
        actual = sorted(response.json()['results'], key=lambda d: d['id'])
        self.assertEqual(actual, expected)


class TestProjectModelVersionsAPI(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.project = ProjectFactory()
        cls.user = cls.project.created_by

        cls.task = TaskFactory(project=cls.project)
        cls.prediction_m1 = PredictionFactory(task=cls.task, model_version='model_1')
        cls.prediction_m1_2 = PredictionFactory(task=cls.task, model_version='model_1')
        cls.prediction_m2 = PredictionFactory(task=cls.task, model_version='model_2')
        cls.prediction_m3 = PredictionFactory(task=cls.task, model_version='model_3')

        # To test ordering by last used
        cls.prediction_m2.created_at = timezone.now()
        cls.prediction_m2.save()

    def test_no_params(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.get(f'/api/projects/{self.project.id}/model-versions')
        assert response.status_code == 200
        assert response.json() == {
            'model_2': 1,
            'model_3': 1,
            'model_1': 2,
        }

    def test_limit(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.get(f'/api/projects/{self.project.id}/model-versions?limit=2')
        assert response.status_code == 200
        assert response.json() == {
            'model_2': 1,
            'model_3': 1,
        }

    def test_extended(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.get(f'/api/projects/{self.project.id}/model-versions?extended=true')
        assert response.status_code == 200
        assert response.json()['live'] is None
        assert response.json()['static'][0]['model_version'] == 'model_2'
        assert response.json()['static'][0]['count'] == 1
        assert response.json()['static'][1]['model_version'] == 'model_3'
        assert response.json()['static'][1]['count'] == 1
        assert response.json()['static'][2]['model_version'] == 'model_1'
        assert response.json()['static'][2]['count'] == 2


class TestProjectAnnotatorsAPI(APITestCase):
    def test_options_are_project_scoped_and_exclude_deleted_members(self):
        project = ProjectFactory()
        visible = UserFactory(active_organization=project.organization)
        deleted = UserFactory(active_organization=project.organization)
        other_project = ProjectFactory(organization=project.organization, created_by=project.created_by)
        other_project_user = UserFactory(active_organization=project.organization)
        AnnotationFactory(project=project, task=TaskFactory(project=project), completed_by=visible)
        AnnotationFactory(project=project, task=TaskFactory(project=project), completed_by=deleted)
        AnnotationFactory(
            project=other_project,
            task=TaskFactory(project=other_project),
            completed_by=other_project_user,
        )
        OrganizationMember.objects.get(organization=project.organization, user=deleted).soft_delete()
        self.client.force_authenticate(user=project.created_by)

        response = self.client.get(f'/api/projects/{project.id}/annotators/')

        assert response.status_code == 200
        assert [user['id'] for user in response.json()] == [visible.id]


class TestProjectDashboardAPI(APITestCase):
    def setUp(self):
        self.project = ProjectFactory()
        self.user = make_member_with_role(self.project.organization, 'manager')
        self.client.force_authenticate(user=self.user)
        self.other_project = ProjectFactory()

    def test_task_trend_has_fourteen_utc_buckets_and_ignores_updates(self):
        now = timezone.now()
        recent_task = TaskFactory(project=self.project)
        Task.objects.filter(pk=recent_task.pk).update(
            created_at=now - timedelta(days=3),
            updated_at=now - timedelta(days=3),
        )
        old_task = TaskFactory(project=self.project)
        Task.objects.filter(pk=old_task.pk).update(
            created_at=now - timedelta(days=20),
            updated_at=now - timedelta(hours=1),
        )
        foreign_task = TaskFactory(project=self.other_project)
        Task.objects.filter(pk=foreign_task.pk).update(created_at=now - timedelta(days=3))

        response = self.client.get(reverse('projects:api:project-dashboard'))

        assert response.status_code == 200
        trend = response.json()['task_trend']
        assert len(trend) == 14
        assert trend[-4]['count'] == 1
        assert sum(item['count'] for item in trend) == 1
        assert trend[0]['date'] < trend[-1]['date']

    def test_dashboard_metrics_are_scoped_to_active_organization(self):
        TaskFactory(project=self.project, is_labeled=True)
        TaskFactory(project=self.project, is_labeled=False)
        TaskFactory(project=self.other_project, is_labeled=True)

        response = self.client.get(reverse('projects:api:project-dashboard'))

        assert response.status_code == 200
        metrics = response.json()['metrics']
        assert metrics['project_count'] == 1
        assert metrics['task_count'] == 2
        assert metrics['completed_task_count'] == 1
        assert metrics['completion_rate'] == 50.0
        assert len(response.json()['recent_projects']) == 1
        assert response.json()['recent_projects'][0]['status'] == '进行中'

    def test_dashboard_rejects_unauthenticated_requests(self):
        self.client.force_authenticate(user=None)

        response = self.client.get(reverse('projects:api:project-dashboard'))

        assert response.status_code == 401
        assert 'metrics' not in response.json()

    def test_dashboard_requires_dashboard_view_permission(self):
        unassigned_user = UserFactory(active_organization=self.project.organization)
        self.client.force_authenticate(user=unassigned_user)

        response = self.client.get(reverse('projects:api:project-dashboard'))

        assert response.status_code == 403
        assert 'metrics' not in response.json()

    def test_active_projects_recent_six_status_and_storage_ignore_foreign_organization(self):
        now = timezone.now()
        active_recent = ProjectFactory(organization=self.project.organization, title='active recent')
        active_config_only = ProjectFactory(organization=self.project.organization, title='config updated only')
        completed = ProjectFactory(organization=self.project.organization, title='completed')
        projects = [
            ProjectFactory(organization=self.project.organization, title=f'p{index}')
            for index in range(5)
        ]
        all_projects = [active_recent, active_config_only, completed, *projects]
        for index, project in enumerate(all_projects, start=1):
            Project.objects.filter(pk=project.pk).update(created_at=now - timedelta(minutes=index))
        Project.objects.filter(pk=self.project.pk).update(created_at=now)

        stale = TaskFactory(project=active_config_only, is_labeled=False)
        Task.objects.filter(pk=stale.pk).update(updated_at=now - timedelta(days=15))
        recent = TaskFactory(project=active_recent, is_labeled=True)
        Task.objects.filter(pk=recent.pk).update(updated_at=now - timedelta(days=13), created_at=now - timedelta(days=2))
        TaskFactory(project=completed, is_labeled=True)
        TaskFactory(project=self.other_project, is_labeled=True)

        upload = FileUpload.objects.create(user=self.user, project=self.project)
        upload.file.save('size.txt', ContentFile(b'1234567'), save=True)
        upload.file_size = 7
        upload.save(update_fields=['file_size'])
        foreign_upload = FileUpload.objects.create(user=self.other_project.created_by, project=self.other_project)
        foreign_upload.file.save('foreign.txt', ContentFile(b'1234567890123'), save=True)
        foreign_upload.file_size = 13
        foreign_upload.save(update_fields=['file_size'])
        export = Export.objects.create(project=self.project, created_by=self.user)
        Export.objects.filter(pk=export.pk).update(file_size=11, file='export.csv')
        converted = ConvertedFormat.objects.create(export=export, project=self.project, export_type='CSV')
        ConvertedFormat.objects.filter(pk=converted.pk).update(file_size=5, file='converted.csv')
        foreign_export = Export.objects.create(project=self.other_project, created_by=self.other_project.created_by)
        Export.objects.filter(pk=foreign_export.pk).update(file_size=100, file='foreign-export.csv')

        Project.objects.filter(pk=active_config_only.pk).update(updated_at=now)

        response = self.client.get(reverse('projects:api:project-dashboard'))

        assert response.status_code == 200
        data = response.json()
        assert data['metrics']['active_project_count'] == 2
        assert data['metrics']['storage_bytes'] == 7 + 11 + 5
        assert data['metrics']['storage_file_count'] == 3
        recent_projects = data['recent_projects']
        assert len(recent_projects) == 6
        assert [item['title'] for item in recent_projects] == [
            self.project.title, 'active recent', 'config updated only', 'completed', 'p0', 'p1',
        ]
        statuses = {item['title']: item['status'] for item in recent_projects}
        assert statuses['active recent'] == '已完成'
        assert statuses['config updated only'] == '待标注'
        assert statuses['completed'] == '已完成'
        assert all(item['id'] != self.other_project.id for item in recent_projects)


class TestProjectOrganizationIsReadOnly(APITestCase):
    """organization is set from the caller's active organization at creation and never from the request body"""

    @classmethod
    def setUpTestData(cls):
        cls.project = ProjectFactory()
        cls.user = cls.project.created_by
        cls.own_organization = cls.project.organization
        cls.foreign_organization = OrganizationFactory()

    def setUp(self):
        self.client.force_authenticate(user=self.user)

    def test_patch_cannot_move_project_into_another_organization(self):
        response = self.client.patch(
            f'/api/projects/{self.project.id}/', {'organization': self.foreign_organization.id}, format='json'
        )

        assert response.status_code == 200
        assert response.json()['organization'] == self.own_organization.id
        self.project.refresh_from_db()
        assert self.project.organization_id == self.own_organization.id

    def test_create_ignores_organization_in_body(self):
        response = self.client.post(
            '/api/projects/', {'title': 'Created', 'organization': self.foreign_organization.id}, format='json'
        )

        assert response.status_code == 201
        assert response.json()['organization'] == self.own_organization.id


class TestProjectTitleLength(APITestCase):
    """UTC-1785: project titles can be up to PROJECT_TITLE_MAX_LEN (100) characters"""

    @classmethod
    def setUpTestData(cls):
        cls.project = ProjectFactory()
        cls.user = cls.project.created_by

    def setUp(self):
        self.client.force_authenticate(user=self.user)

    def test_create_accepts_100_character_title(self):
        title = 'a' * 100

        response = self.client.post('/api/projects/', {'title': title}, format='json')

        assert response.status_code == 201, response.content
        assert Project.objects.get(id=response.json()['id']).title == title

    def test_create_rejects_101_character_title(self):
        response = self.client.post('/api/projects/', {'title': 'a' * 101}, format='json')

        assert response.status_code == 400
        assert 'title' in response.json()['validation_errors']

    def test_rename_to_100_character_title(self):
        title = 'b' * 100

        response = self.client.patch(f'/api/projects/{self.project.id}/', {'title': title}, format='json')

        assert response.status_code == 200, response.content
        self.project.refresh_from_db()
        assert self.project.title == title
