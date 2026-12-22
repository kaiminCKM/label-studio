from django.urls import include, path
from jobs import api

app_name = 'jobs'

_api_urlpatterns = [
    path('', api.JobListCreateAPI.as_view(), name='job-list'),
    path('<int:pk>/', api.JobDetailAPI.as_view(), name='job-detail'),
    path('<int:pk>/pause/', api.JobPauseAPI.as_view(), name='job-pause'),
    path('<int:pk>/resume/', api.JobResumeAPI.as_view(), name='job-resume'),
    path('<int:pk>/cancel/', api.JobCancelAPI.as_view(), name='job-cancel'),
    path('<int:pk>/retry/', api.JobRetryAPI.as_view(), name='job-retry'),
]

urlpatterns = [
    path('api/jobs/', include((_api_urlpatterns, app_name), namespace='api')),
]
