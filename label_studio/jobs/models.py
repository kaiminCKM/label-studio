"""Unified async job and job item models."""

from django.conf import settings
from django.db import models
from jobs.constants import ExecutionMode, ItemStatus, Status


class AsyncJob(models.Model):
    organization = models.ForeignKey(
        'organizations.Organization', on_delete=models.CASCADE, related_name='jobs'
    )
    project = models.ForeignKey(
        'projects.Project',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='jobs',
    )
    job_type = models.CharField(max_length=64, db_index=True)
    name = models.CharField(max_length=255)
    payload = models.JSONField(default=dict, blank=True)
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.PENDING, db_index=True)
    pause_requested = models.BooleanField(default=False)
    cancel_requested = models.BooleanField(default=False)
    total_count = models.PositiveIntegerField(default=0)
    processed_count = models.PositiveIntegerField(default=0)
    succeeded_count = models.PositiveIntegerField(default=0)
    failed_count = models.PositiveIntegerField(default=0)
    execution_mode = models.CharField(max_length=8, choices=ExecutionMode.choices, default=ExecutionMode.SYNC)
    error = models.TextField(blank=True, default='')
    rq_job_id = models.CharField(max_length=255, null=True, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='jobs',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    started_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)
    finished_at = models.DateTimeField(null=True, blank=True)
    deleted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at', '-id']
        indexes = [
            models.Index(fields=['organization', 'status', '-created_at'], name='async_job_org_status_created'),
            models.Index(fields=['organization', 'job_type', '-created_at'], name='async_job_org_type_created'),
        ]

    def __str__(self):
        return f'{self.job_type}:{self.pk}:{self.status}'


class AsyncJobItem(models.Model):
    job = models.ForeignKey(AsyncJob, on_delete=models.CASCADE, related_name='items')
    item_key = models.CharField(max_length=255)
    status = models.CharField(max_length=16, choices=ItemStatus.choices, default=ItemStatus.PENDING)
    attempts = models.PositiveIntegerField(default=0)
    last_error = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['id']
        constraints = [
            models.UniqueConstraint(fields=['job', 'item_key'], name='async_job_item_unique_job_key'),
        ]
        indexes = [
            models.Index(fields=['job', 'status', 'id'], name='async_job_item_job_status_id'),
        ]

    def __str__(self):
        return f'{self.job_id}:{self.item_key}:{self.status}'
