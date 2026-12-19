import csv
import io
import json
from datetime import date, datetime

from django.core.exceptions import ValidationError
from django.db import transaction
from django.http import HttpResponse
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from .analysis import checked_record
from .finance import dec
from .models import ActualObservation, ResearchRecord
from .survey import clean, read_rows

ACTUAL_HEADERS = ("external_id", "date", "sku", "channel", "segment", "orders", "units",
                  "revenue", "cogs", "channel_cost", "marketing", "fixed", "source")
RESEARCH_HEADERS = ("key", "label", "data_json")


def safe_cell(value):
    return "'" + value if isinstance(value, str) and value.startswith(("=", "+", "-", "@", "\r", "\n", "\t")) else value


def report_file(encoding, name, tables):
    if encoding not in ("csv", "xlsx", "pdf"):
        raise ValidationError("Choose CSV, Excel or PDF.")
    if encoding == "csv":
        buffer = io.StringIO(newline="")
        writer = csv.writer(buffer)
        if len(tables) == 1:
            _, headers, rows = tables[0]
            writer.writerow(headers)
            writer.writerows([safe_cell(value) for value in row] for row in rows)
        else:
            for title, headers, rows in tables:
                writer.writerow([title])
                writer.writerow(headers)
                writer.writerows([safe_cell(value) for value in row] for row in rows)
                writer.writerow([])
        body, content_type = buffer.getvalue().encode("utf-8-sig"), "text/csv; charset=utf-8"
    elif encoding == "xlsx":
        buffer = io.BytesIO()
        workbook = Workbook()
        workbook.remove(workbook.active)
        for title, headers, rows in tables:
            sheet = workbook.create_sheet(title[:31])
            sheet.append(headers)
            for row in rows:
                sheet.append([safe_cell(value) for value in row])
            for cell in sheet[1]:
                cell.fill = PatternFill("solid", fgColor="382617")
                cell.font = Font(color="FFFFFF", bold=True)
                sheet.column_dimensions[cell.column_letter].width = min(40, max(14, len(str(cell.value)) + 4))
            sheet.freeze_panes = "A2"
            sheet.auto_filter.ref = sheet.dimensions
        workbook.save(buffer)
        body, content_type = buffer.getvalue(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    else:
        buffer = io.BytesIO()
        styles = getSampleStyleSheet()
        report = SimpleDocTemplate(buffer, pagesize=landscape(A4), leftMargin=30, rightMargin=30)
        story = [Paragraph("BiteCraft | Business strategy", styles["Title"]),
                 Paragraph("Internal planning report. Currency values are in INR.", styles["Normal"])]
        for title, headers, rows in tables:
            story.extend([Spacer(1, 14), Paragraph(title, styles["Heading2"])])
            data = [list(headers)] + [[str(value)[:80] if value is not None else "-" for value in row] for row in rows]
            table = Table(data, repeatRows=1, colWidths=[report.width / max(1, len(headers))] * len(headers))
            table.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#382617")),
                                       ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                                       ("FONTSIZE", (0, 0), (-1, -1), 8),
                                       ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                                       ("TOPPADDING", (0, 0), (-1, -1), 6),
                                       ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#fff5e8")])]))
            story.append(table)
        report.build(story)
        body, content_type = buffer.getvalue(), "application/pdf"
    response = HttpResponse(body, content_type=content_type)
    response["Content-Disposition"] = f'attachment; filename="bitecraft-{name}.{encoding}"'
    return response


def tables_for(result, label):
    summary = result["summary"]
    selected = ("orders", "units", "revenue", "discount", "tax", "returns", "cogs", "gross", "channel_cost", "marketing",
                "fixed", "contribution", "profit", "cash_flow", "working_capital")
    def row_for(data, names):
        return tuple(round(data[key], 2) if isinstance(data.get(key), (int, float)) or hasattr(data.get(key), "quantize") else data.get(key) for key in names)
    return [
        ("Summary", ("Data classification", "Metric", "Value"), [(label, key, row_for(summary, (key,))[0]) for key in summary]),
        ("Monthly", ("Month", *selected), [row_for(row, ("name", *selected)) for row in result["months"]]),
        ("SKU", ("SKU", "Orders", "Units", "Revenue", "Contribution", "Profit"), [row_for(row, ("name", "orders", "units", "revenue", "contribution", "profit")) for row in result["skus"]]),
        ("Channels", ("Channel", "Orders", "Units", "Revenue", "Contribution", "Profit"), [row_for(row, ("name", "orders", "units", "revenue", "contribution", "profit")) for row in result["channels"]]),
    ]


def template(kind, encoding):
    if kind == "actual":
        headers, rows = ACTUAL_HEADERS, []
    elif kind == "research":
        headers = RESEARCH_HEADERS
        rows = [(item.key, item.label, json.dumps(item.data, ensure_ascii=False)) for item in ResearchRecord.objects.all()]
    else:
        raise ValidationError("Choose an actuals or research template.")
    if encoding not in ("csv", "xlsx"):
        raise ValidationError("Templates are available in CSV and Excel.")
    return report_file(encoding, kind + "-template", [(kind.capitalize(), headers, rows)])


@transaction.atomic
def import_table(kind, filename, raw, products, channels, segments):
    rows = read_rows(filename, raw)
    headers = ACTUAL_HEADERS if kind == "actual" else RESEARCH_HEADERS if kind == "research" else None
    if not headers or not rows or tuple(clean(value) for value in rows[0]) != headers:
        raise ValidationError("Use the matching template and preserve its header row.")
    added = duplicates = 0
    seen = set()
    skus = {p["id"] for p in products}
    for row_number, values in enumerate(rows[1:], 2):
        if not any(value is not None and value != "" for value in values):
            continue
        if len(values) != len(headers):
            raise ValidationError(f"Row {row_number} has an incorrect number of columns.")
        row = dict(zip(headers, values))
        key = clean(values[0])
        if key in seen:
            duplicates += 1
            continue
        seen.add(key)
        try:
            if kind == "research":
                item = ResearchRecord.objects.select_for_update().filter(key=key).first()
                if item is None:
                    raise ValidationError("Unknown research record key.")
                label, data = checked_record(item, {"label": clean(row["label"]), "data": json.loads(row["data_json"])})
                if label == item.label and data == item.data:
                    duplicates += 1
                else:
                    item.label, item.data = label, data
                    item.save(update_fields=["label", "data", "updated_at"])
                    added += 1
                continue
            if len(key) > 100 or not key or clean(row["sku"]) not in skus or clean(row["channel"]) not in channels:
                raise ValidationError("Enter a unique ID and valid storefront SKU and channel IDs.")
            source, segment = clean(row["source"]), clean(row["segment"])
            if not source or len(source) > 200 or segment and segment not in segments:
                raise ValidationError("Enter a source and a supported segment ID.")
            observed = row["date"]
            observed = observed.date() if isinstance(observed, datetime) else date.fromisoformat(str(observed))
            data = {"sku": row["sku"], "channel": row["channel"], "segment": segment, "source": source, "date": observed}
            for field in ("orders", "units", "revenue", "cogs", "channel_cost", "marketing", "fixed"):
                number = dec(row[field])
                if not 0 <= number < 1_000_000_000 or (field in ("orders", "units") and number != int(number)):
                    raise ValidationError(f"Enter a supported non-negative {field} value.")
                data[field] = int(number) if field in ("orders", "units") else number
            _, created = ActualObservation.objects.get_or_create(external_id=key, defaults=data)
            added += int(created)
            duplicates += int(not created)
        except (ValidationError, ValueError, TypeError) as error:
            detail = error.messages[0] if isinstance(error, ValidationError) else str(error)
            raise ValidationError(f"Row {row_number}. {detail}") from None
    return {"added": added, "duplicates": duplicates, "message": f"Saved {added} rows. Skipped {duplicates} duplicates."}

