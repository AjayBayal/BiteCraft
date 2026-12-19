import json
from decimal import Decimal
from functools import wraps

from django.core.exceptions import ValidationError
from django.db import transaction
from django.http import JsonResponse
from django.views.decorators.cache import never_cache

from .analysis import CLASSIFICATIONS, KINDS, actual_data, checked_record, filters_from, market_data, records
from .catalogue import catalogue
from .finance import CASES, CONTROLS, SEGMENTS, calculate, validated_overrides
from .models import ResearchRecord, SavedScenario, SurveyResponse
from .reports import import_table, report_file, tables_for, template
from .survey import import_survey, survey_analysis


def plain(value):
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, dict):
        return {key: plain(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [plain(item) for item in value]
    return value


def response(payload, status=200):
    return JsonResponse(plain(payload), status=status)


def staff_api(*methods):
    def decorate(view):
        @never_cache
        @wraps(view)
        def wrapped(request, *args, **kwargs):
            if not request.user.is_authenticated or not request.user.is_active or not request.user.is_staff:
                return response({"error": "BiteCraft staff access is required."}, 403)
            if request.method not in methods:
                return response({"error": "Unsupported method."}, 405)
            try:
                return view(request, *args, **kwargs)
            except ValidationError as error:
                return response({"error": " ".join(error.messages)}, 400)
        return wrapped
    return decorate


def body(request):
    try:
        data = json.loads(request.body or "{}")
        if isinstance(data, dict):
            return data
    except (ValueError, UnicodeError):
        pass
    raise ValidationError("Use a valid JSON object.")


def inputs(data):
    products, promotion = catalogue()
    items = records()
    if not any(row["group"] == "driver" for row in items):
        raise ValidationError("Run populate_strategy to load the strategy model.")
    filters = filters_from(data.get("filters", {}), products, items, SEGMENTS)
    case = data.get("case", "base")
    if case not in CASES:
        raise ValidationError("Choose conservative, base or optimistic.")
    overrides = validated_overrides(data.get("overrides", {}))
    return items, products, promotion, case, filters, overrides


@staff_api("GET")
def bootstrap(request):
    products, promotion = catalogue()
    items = records()
    return response({
        "ready": any(item["group"] == "driver" for item in items),
        "products": products, "promotion": promotion, "records": items, "cases": CASES,
        "kinds": KINDS, "segments": {key: value[0] for key, value in SEGMENTS.items()}, "classifications": CLASSIFICATIONS,
        "controls": {key: dict(label=label, min=low, max=high, value=value, unit=unit)
                     for key, (label, low, high, value, unit) in CONTROLS.items()},
    })


@staff_api("POST")
def analysis(request):
    data = body(request)
    items, products, promotion, case, filters, overrides = inputs(data)
    result = calculate(items, products, promotion, case, filters, overrides)
    result["actual"] = actual_data(filters, products)
    result["market"] = market_data(items, result["summary"]["revenue"], case)
    if data.get("compare"):
        result["comparisons"] = [
            {"case": variant, **(calculate(items, products, promotion, variant, filters, detail=False)["summary"]
                                if variant != case or overrides else result["summary"])}
            for variant in CASES
        ]
    if data.get("simulate") or overrides:
        result["baseline"] = (calculate(items, products, promotion, case, filters, detail=False)["summary"]
                              if overrides else result["summary"])
        sensitivity = []
        target = result.get("unitDecision", {}).get("current", {})
        pivot = Decimal(str(overrides.get("selling_price", target.get("price", 89))))
        for change in (-10, 0, 10):
            price = max(Decimal(1), min(Decimal(400), pivot * (100 + change) / 100))
            result_item = result["summary"] if not change else calculate(
                items, products, promotion, case, filters, {**overrides, "selling_price": price}, detail=False)["summary"]
            sensitivity.append({"name": f"{change:+d}%" if change else "Current", "price": price,
                                "profit": result_item["profit"], "margin": result_item["margin"],
                                "breakeven_units": result_item["breakeven_units"]})
        result["sensitivity"] = sensitivity
    return response(result)


@staff_api("GET")
def survey(request):
    try:
        x, y = (int(request.GET.get(key, default)) for key, default in (("x", "1"), ("y", "15")))
    except ValueError:
        raise ValidationError("Choose valid survey questions.") from None
    segment = request.GET.get("segment", "")
    if not 1 <= x <= 22 or not 1 <= y <= 22 or segment and segment not in SEGMENTS:
        raise ValidationError("Choose valid survey questions and segment.")
    return response(survey_analysis(x, y, segment))


@staff_api("PUT")
def survey_response(request, pk):
    data = body(request)
    excluded, reason = data.get("excluded"), data.get("reason", "")
    if not isinstance(excluded, bool) or not isinstance(reason, str) or len(reason) > 200 or excluded and not reason.strip():
        raise ValidationError("Include a reason when excluding a response.")
    changed = SurveyResponse.objects.filter(pk=pk).update(excluded=excluded, exclusion_reason=reason if excluded else "")
    return response({"saved": True}) if changed else response({"error": "Response not found."}, 404)


@staff_api("PUT")
@transaction.atomic
def record(request, key):
    item = ResearchRecord.objects.select_for_update().filter(key=key).first()
    if not item:
        return response({"error": "Research record not found."}, 404)
    item.label, item.data = checked_record(item, body(request))
    item.save(update_fields=["label", "data", "updated_at"])
    return response({"key": key, "label": item.label, "data": item.data})


@staff_api("GET", "POST")
def scenarios(request):
    owned = SavedScenario.objects.filter(owner=request.user)
    if request.method == "GET":
        return response({"scenarios": list(owned.values("id", "name", "case", "overrides", "updated_at"))})
    data = body(request)
    name, case = data.get("name"), data.get("case", "base")
    if not isinstance(name, str) or not name.strip() or len(name) > 100 or case not in CASES:
        raise ValidationError("Enter a valid scenario name and case.")
    overrides = validated_overrides(data.get("overrides", {}))
    item, _ = owned.update_or_create(owner=request.user, name=name.strip(), defaults={
        "case": case, "overrides": {key: str(value) for key, value in overrides.items()},
    })
    return response({"id": item.id, "name": item.name})


@staff_api("POST")
def upload(request, kind):
    attachment = request.FILES.get("file")
    if not attachment or attachment.size > 4_000_000:
        raise ValidationError("Choose a CSV or XLSX file under 4 MB.")
    raw = attachment.read()
    if kind == "survey":
        return response(import_survey(attachment.name, raw))
    products, _ = catalogue()
    channels = set(ResearchRecord.objects.filter(group="channel").values_list("key", flat=True))
    return response(import_table(kind, attachment.name, raw, products, channels, SEGMENTS))


@staff_api("GET")
def download_template(request, kind, encoding):
    return template(kind, encoding)


@staff_api("POST")
def export(request, encoding):
    items, products, promotion, case, filters, overrides = inputs(body(request))
    actual = filters.get("classification") == "actual"
    result = actual_data(filters, products) if actual else calculate(items, products, promotion, case, filters, overrides)
    return report_file(encoding, "actuals" if actual else case + "-forecast",
                       tables_for(result, "Actual" if actual else f"Projection ({case})"))

