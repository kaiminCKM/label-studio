"""DRF views for async jobs."""

from jobs import health, services
from jobs.serializers import AsyncJobSerializer, JobCreateSerializer, JobRetrySerializer
from jobs.services import JobOperationError
from rest_framework import status
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView


class JobPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 100


class BaseJobAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def error_response(self, exc):
        return Response({'detail': exc.detail}, status=exc.status_code)


class JobListCreateAPI(BaseJobAPIView):
    def get(self, request):
        try:
            queryset = services.list_jobs(request.user, request.query_params)
        except JobOperationError as exc:
            return self.error_response(exc)
        paginator = JobPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)
        jobs = list(page)
        health.ensure_jobs_fresh(jobs)
        serializer = AsyncJobSerializer(jobs, many=True)
        return paginator.get_paginated_response(serializer.data)

    def post(self, request):
        serializer = JobCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            job = services.create_job(request.user, serializer.validated_data)
        except JobOperationError as exc:
            return self.error_response(exc)
        return Response(AsyncJobSerializer(job).data, status=status.HTTP_201_CREATED)


class JobDetailAPI(BaseJobAPIView):
    def get(self, request, pk):
        try:
            job = services.get_job(request.user, pk)
        except JobOperationError as exc:
            return self.error_response(exc)
        health.ensure_jobs_fresh([job])
        return Response(AsyncJobSerializer(job).data)

    def delete(self, request, pk):
        try:
            services.delete_job(request.user, pk)
        except JobOperationError as exc:
            return self.error_response(exc)
        return Response(status=status.HTTP_204_NO_CONTENT)


class JobPauseAPI(BaseJobAPIView):
    def post(self, request, pk):
        try:
            job = services.pause_job(request.user, pk)
        except JobOperationError as exc:
            return self.error_response(exc)
        return Response(AsyncJobSerializer(job).data)


class JobResumeAPI(BaseJobAPIView):
    def post(self, request, pk):
        try:
            job = services.resume_job(request.user, pk)
        except JobOperationError as exc:
            return self.error_response(exc)
        return Response(AsyncJobSerializer(job).data)


class JobCancelAPI(BaseJobAPIView):
    def post(self, request, pk):
        try:
            job = services.cancel_job(request.user, pk)
        except JobOperationError as exc:
            return self.error_response(exc)
        return Response(AsyncJobSerializer(job).data)


class JobRetryAPI(BaseJobAPIView):
    def post(self, request, pk):
        serializer = JobRetrySerializer(data=request.data or {})
        serializer.is_valid(raise_exception=True)
        try:
            job = services.retry_job(request.user, pk, serializer.validated_data['scope'])
        except JobOperationError as exc:
            return self.error_response(exc)
        return Response(AsyncJobSerializer(job).data)
