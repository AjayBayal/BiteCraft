from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.core.exceptions import ValidationError
from django.db import transaction

from strategy.catalogue import catalogue
from strategy.models import ResearchRecord
from strategy.reference import seed_records
from strategy.survey import import_survey


class Command(BaseCommand):
    help = "Seed missing BiteCraft strategy records and optionally import the private survey."

    def add_arguments(self, parser):
        parser.add_argument("--survey", type=Path, help="Path to the private survey workbook or CSV")
        parser.add_argument("--skip-survey", action="store_true")

    @transaction.atomic
    def handle(self, *args, **options):
        products, _ = catalogue()
        added = 0
        entries = seed_records(products)
        if len({record["key"] for record in entries}) != len(entries):
            raise CommandError("Strategy research keys must be unique.")
        for record in entries:
            key = record["key"]
            _, created = ResearchRecord.objects.get_or_create(key=key, defaults={k: v for k, v in record.items() if k != "key"})
            added += int(created)
        self.stdout.write(self.style.SUCCESS(f"Added {added} strategy records. Existing edits were preserved."))
        if options["skip_survey"]:
            return
        files = sorted((settings.BASE_DIR.parent / "data/research").glob("Protein Bar Consumer Survey*.xlsx"))
        filename = options["survey"] or next(iter(files), None)
        if filename:
            try:
                result = import_survey(filename.name, filename.read_bytes())
            except (OSError, ValidationError) as error:
                raise CommandError(str(error)) from error
            self.stdout.write(self.style.SUCCESS(result["message"]))
        else:
            self.stdout.write("No private survey file found. Use --survey to import it later.")

