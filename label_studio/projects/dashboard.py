from datetime import timedelta
from datetime import timezone as dt_timezone

from data_export.models import ConvertedFormat, Export
from data_import.models import FileUpload
from django.db.models import Count, Q, Sum, Value
from django.db.models.functions import Coalesce, TruncDate
from django.utils import timezone
from projects.models import Project
from tasks.models import Task

ACTIVE_WINDOW = timedelta(days=14)
TREND_DAYS = 14
RECENT_PROJECT_LIMIT = 6


def _completion_rate(task_count, completed_task_count):
    if not task_count:
        return 0.0
    return completed_task_count * 100.0 / task_count


def _project_status(task_count, completed_task_count):
    if not task_count or not completed_task_count:
        return '待标注'
    if completed_task_count < task_count:
        return '进行中'
    return '已完成'


def _sum_asset_sizes(model, project_queryset, project_lookup='project__in'):
    assets = model.objects.filter(**{project_lookup: project_queryset})
    result = assets.aggregate(
        total=Coalesce(Sum('file_size'), Value(0)),
        count=Count('pk'),
    )
    return int(result['total']), int(result['count'])


def _storage_metrics(projects):
    total_bytes = 0
    total_count = 0
    for model, project_lookup in (
        (FileUpload, 'project__in'),
        (Export, 'project__in'),
        (ConvertedFormat, 'export__project__in'),
    ):
        asset_bytes, asset_count = _sum_asset_sizes(model, projects, project_lookup)
        total_bytes += asset_bytes
        total_count += asset_count
    return total_bytes, total_count


def _recent_projects(projects):
    annotated_projects = (
        projects.annotate(
            dashboard_task_count=Count('tasks'),
            dashboard_completed_task_count=Count('tasks', filter=Q(tasks__is_labeled=True)),
        )
        .order_by('-created_at', '-id')[:RECENT_PROJECT_LIMIT]
    )
    recent_projects = []
    for project in annotated_projects:
        task_count = project.dashboard_task_count
        completed_task_count = project.dashboard_completed_task_count
        recent_projects.append(
            {
                'id': project.id,
                'title': project.title,
                'task_count': task_count,
                'completed_task_count': completed_task_count,
                'completion_rate': _completion_rate(task_count, completed_task_count),
                'status': _project_status(task_count, completed_task_count),
                'color': project.color,
            }
        )
    return recent_projects


def _task_trend(tasks, now):
    utc_now = now.astimezone(dt_timezone.utc)
    today = utc_now.date()
    first_day = today - timedelta(days=TREND_DAYS - 1)
    start = timezone.datetime.combine(first_day, timezone.datetime.min.time(), tzinfo=dt_timezone.utc)
    end = start + timedelta(days=TREND_DAYS)
    counts = {
        row['date']: row['count']
        for row in tasks.filter(created_at__gte=start, created_at__lt=end)
        .annotate(date=TruncDate('created_at', tzinfo=dt_timezone.utc))
        .values('date')
        .annotate(count=Count('id'))
    }
    return [
        {'date': first_day + timedelta(days=offset), 'count': counts.get(first_day + timedelta(days=offset), 0)}
        for offset in range(TREND_DAYS)
    ]


def build_dashboard(organization):
    projects = Project.objects.filter(organization=organization)
    tasks = Task.objects.filter(project__in=projects)
    task_count = tasks.count()
    completed_task_count = tasks.filter(is_labeled=True).count()
    now = timezone.now()
    active_project_count = (
        tasks.filter(updated_at__gte=now - ACTIVE_WINDOW, updated_at__lte=now)
        .values('project_id')
        .distinct()
        .count()
    )
    storage_bytes, storage_file_count = _storage_metrics(projects)

    return {
        'metrics': {
            'project_count': projects.count(),
            'task_count': task_count,
            'completed_task_count': completed_task_count,
            'completion_rate': _completion_rate(task_count, completed_task_count),
            'active_project_count': active_project_count,
            'storage_bytes': storage_bytes,
            'storage_file_count': storage_file_count,
        },
        'recent_projects': _recent_projects(projects),
        'task_trend': _task_trend(tasks, now),
    }
