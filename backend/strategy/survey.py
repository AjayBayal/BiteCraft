import csv
import hashlib
import io
import json
import re
from collections import Counter
from pathlib import PurePath
from zipfile import BadZipFile, ZipFile

from django.core.exceptions import ValidationError
from django.db import transaction
from openpyxl import load_workbook

from .models import SurveyBatch, SurveyResponse

SHEET = "Form_Responses"
MULTI = {6, 7, 10, 11, 12, 20, 22}
UBE = {13, 14}
PHRASES = (
    "During travel, flights, or trekking", "Short, simple ingredient list",
    "Artificial colours, flavours, or preservatives", "Gyms, yoga/pilates studios, or running clubs",
    "Recommendations from certified nutritionists, doctors, or fitness coaches",
    "Free tasting samples at my gym, run club, or office",
)
TOPICS = (
    "Lifestyle", "Age", "Diet", "Consumption frequency", "Recent brands", "Snack occasions",
    "Purchase priorities", "Pain points", "Nutrition", "Ingredient preferences", "Ingredients to avoid",
    "Flavours", "Ube awareness", "Ube interest", "Product concepts", "Bargain price", "Acceptable upper price",
    "Price perception", "Purchase channels", "Packaging and formats", "Trial choice", "Marketing influences", "Open feedback",
)


def split_options(answer):
    for index, phrase in enumerate(PHRASES):
        answer = answer.replace(phrase, f"\x00{index}\x00")
    depth = 0
    start = 0
    options = []
    for index, char in enumerate(answer):
        if char in "([":
            depth += 1
        elif char in ")]":
            depth = max(0, depth - 1)
        elif char == "," and depth == 0:
            options.append(answer[start:index].strip())
            start = index + 1
    options.append(answer[start:].strip())
    for index, phrase in enumerate(PHRASES):
        options = [option.replace(f"\x00{index}\x00", phrase) for option in options]
    return list(dict.fromkeys(option for option in options if option))


def read_rows(filename, raw, worksheet=None):
    if len(raw) > 4_000_000:
        raise ValidationError("Upload a file under 4 MB.")
    if filename.lower().endswith(".csv"):
        try:
            return list(csv.reader(io.StringIO(raw.decode("utf-8-sig"), newline="")))
        except (UnicodeError, csv.Error) as error:
            raise ValidationError("Use a UTF-8 CSV file.") from error
    if not filename.lower().endswith(".xlsx"):
        raise ValidationError("Upload a CSV or XLSX file.")
    try:
        with ZipFile(io.BytesIO(raw)) as archive:
            if sum(item.file_size for item in archive.infolist()) > 24_000_000:
                raise ValidationError("The expanded worksheet is too large.")
        book = load_workbook(io.BytesIO(raw), read_only=True, data_only=True, keep_links=False)
        try:
            if worksheet and worksheet not in book.sheetnames:
                raise ValidationError(f"The workbook must contain the {worksheet} worksheet.")
            sheet = book[worksheet] if worksheet else book.active
            if sheet.max_row and sheet.max_row > 6000 or sheet.max_column and sheet.max_column > 100:
                raise ValidationError("Use a worksheet with up to 6,000 rows and 100 columns.")
            return list(sheet.iter_rows(max_row=sheet.max_row or 6000, max_col=sheet.max_column or 100, values_only=True))
        finally:
            book.close()
    except (BadZipFile, OSError, KeyError, ValueError, SyntaxError) as error:
        raise ValidationError("This spreadsheet could not be read.") from error


def clean(value):
    return " ".join(str(value).split()) if value is not None else ""


@transaction.atomic
def import_survey(filename, raw):
    fingerprint = hashlib.sha256(raw).hexdigest()
    if SurveyBatch.objects.filter(fingerprint=fingerprint).exists():
        return {"added": 0, "duplicates": 1, "message": "This survey file was already imported."}
    rows = read_rows(filename, raw, SHEET)
    if not rows:
        raise ValidationError("The survey has no header.")
    indexes = [index for index, value in enumerate(rows[0]) if clean(value) and clean(value).casefold() != "index"]
    if len(indexes) != 23:
        raise ValidationError("The survey requires 23 question columns plus an optional Index column.")
    questions = {str(n): clean(rows[0][index]) for n, index in enumerate(indexes, 1)}
    batch, created = SurveyBatch.objects.get_or_create(
        fingerprint=fingerprint, defaults={"filename": PurePath(filename).name[:200], "worksheet": SHEET,
                                           "question_count": 23, "questions": questions},
    )
    if not created:
        return {"added": 0, "duplicates": 1, "message": "This survey file was already imported."}
    added = duplicates = 0
    seen = Counter()
    for row_number, row in enumerate(rows[1:], 2):
        answer = {}
        for number, index in enumerate(indexes, 1):
            value = clean(row[index])[:3000] if index < len(row) else ""
            answer[str(number)] = split_options(value) if value and number in MULTI else value or None
        if not any(answer.values()):
            continue
        signature = json.dumps(answer, sort_keys=True, ensure_ascii=False)
        seen[signature] += 1
        row_hash = hashlib.sha256(f"{seen[signature]}\n{signature}".encode()).hexdigest()
        _, created = SurveyResponse.objects.get_or_create(fingerprint=row_hash, defaults={
            "batch": batch, "row_number": row_number, "answers": answer,
        })
        added += int(created)
        duplicates += int(not created)
    return {"added": added, "duplicates": duplicates, "message": f"Imported {added} survey responses. Skipped {duplicates} duplicates."}


def values(answers, question):
    answer = answers.get(str(question))
    return answer if isinstance(answer, list) else [answer] if answer else []


def segment_for(answers):
    lifestyle = " ".join(values(answers, 1)).lower()
    if any(word in lifestyle for word in ("gym", "runner", "outdoor")):
        return "fitness"
    if "student" in lifestyle or "college" in lifestyle:
        return "explorers"
    if "parent" in lifestyle:
        return "family"
    return "convenience"


def survey_analysis(x=1, y=15, segment=""):
    rows = list(SurveyResponse.objects.only("id", "answers", "excluded", "exclusion_reason", "row_number"))
    active = [row for row in rows if not row.excluded and (not segment or segment == segment_for(row.answers))]
    prompts = SurveyBatch.objects.order_by("id").values_list("questions", flat=True).first() or {}
    charts = []
    for question, topic in enumerate(TOPICS, 1):
        answers = [values(row.answers, question) for row in active]
        answered = sum(bool(response) for response in answers)
        counts = Counter(value for response in answers for value in response) if question != 23 else Counter()
        charts.append({
            "id": question, "label": topic, "question": prompts.get(str(question), topic),
            "answered": answered, "missing": len(active) - answered, "multi": question in MULTI, "ube": question in UBE,
            "items": [{"name": key, "count": count, "share": count / answered if answered else None} for key, count in counts.most_common()],
        })
    crosses = Counter((a, b) for row in active for a in values(row.answers, x) for b in values(row.answers, y))
    return {"count": len(active), "total": len(rows), "excluded": sum(row.excluded for row in rows), "questions": charts,
            "segments": dict(Counter(segment_for(row.answers) for row in active)),
            "crossTab": [{"row": a, "column": b, "count": count} for (a, b), count in crosses.most_common(100)],
            "feedback": [str(row.answers["23"]) for row in active if row.answers.get("23")],
            "rows": [{"id": row.id, "number": row.row_number, "excluded": row.excluded, "reason": row.exclusion_reason,
                      "segment": segment_for(row.answers), "answers": row.answers} for row in rows if not segment or segment == segment_for(row.answers)]}

