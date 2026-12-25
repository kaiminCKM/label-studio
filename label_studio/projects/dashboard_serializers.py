from rest_framework import serializers


class DashboardMetricsSerializer(serializers.Serializer):
    project_count = serializers.IntegerField()
    task_count = serializers.IntegerField()
    completed_task_count = serializers.IntegerField()
    completion_rate = serializers.FloatField()
    active_project_count = serializers.IntegerField()
    storage_bytes = serializers.IntegerField()
    storage_file_count = serializers.IntegerField()


class DashboardProjectSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    title = serializers.CharField(allow_null=True)
    task_count = serializers.IntegerField()
    completed_task_count = serializers.IntegerField()
    completion_rate = serializers.FloatField()
    status = serializers.CharField()
    color = serializers.CharField(allow_null=True, allow_blank=True)


class DashboardTrendItemSerializer(serializers.Serializer):
    date = serializers.DateField(format='%Y-%m-%d')
    count = serializers.IntegerField()


class ProjectDashboardSerializer(serializers.Serializer):
    metrics = DashboardMetricsSerializer()
    recent_projects = DashboardProjectSerializer(many=True)
    task_trend = DashboardTrendItemSerializer(many=True)
