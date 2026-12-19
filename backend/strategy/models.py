from django.conf import settings
from django.db import models


class ResearchRecord(models.Model):
    key = models.SlugField(max_length=90, primary_key=True)
    group = models.CharField(max_length=24, db_index=True)
    label = models.CharField(max_length=160)
    classification = models.CharField(max_length=24)
    data = models.JSONField(default=dict)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["group", "key"]


class SurveyBatch(models.Model):
    fingerprint = models.CharField(max_length=64, unique=True)
    filename = models.CharField(max_length=200)
    worksheet = models.CharField(max_length=64)
    question_count = models.PositiveIntegerField(default=0)
    questions = models.JSONField(default=dict)
    imported_at = models.DateTimeField(auto_now_add=True)


class SurveyResponse(models.Model):
    batch = models.ForeignKey(SurveyBatch, on_delete=models.PROTECT)
    fingerprint = models.CharField(max_length=64, unique=True)
    row_number = models.PositiveIntegerField()
    answers = models.JSONField()
    excluded = models.BooleanField(default=False)
    exclusion_reason = models.CharField(max_length=200, blank=True)

    class Meta:
        ordering = ["batch_id", "row_number"]


class SavedScenario(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    name = models.CharField(max_length=100)
    case = models.CharField(max_length=12)
    overrides = models.JSONField(default=dict)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["owner", "name"], name="strategy_unique_owner_scenario")]
        ordering = ["-updated_at"]


class ActualObservation(models.Model):
    external_id = models.CharField(max_length=100, unique=True)
    date = models.DateField(db_index=True)
    sku = models.SlugField(max_length=80)
    channel = models.SlugField(max_length=80)
    segment = models.CharField(max_length=80, blank=True)
    orders = models.PositiveIntegerField(default=0)
    units = models.PositiveIntegerField(default=0)
    revenue = models.DecimalField(max_digits=16, decimal_places=2)
    cogs = models.DecimalField(max_digits=16, decimal_places=2)
    channel_cost = models.DecimalField(max_digits=16, decimal_places=2)
    marketing = models.DecimalField(max_digits=16, decimal_places=2)
    fixed = models.DecimalField(max_digits=16, decimal_places=2)
    source = models.CharField(max_length=200)

    class Meta:
        ordering = ["date", "external_id"]

