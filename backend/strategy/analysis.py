from collections import defaultdict
from datetime import date
from decimal import Decimal
import re

from django.core.exceptions import ValidationError
from django.core.validators import URLValidator

from .finance import CASES, ZERO, case_value, dec, ratio, collect, totals
from .models import ActualObservation, ResearchRecord

RECORD_FIELDS = ("key", "group", "label", "classification", "data")
CLASSIFICATIONS = {
    "research": "Verified research", "primary": "Primary survey",
    "benchmark": "Industry benchmark", "assumption": "Business assumption",
    "calculated": "Calculated value", "projected": "Projected performance", "actual": "Actual data",
}
KINDS = {"bars": "Adult bars", "wafers": "Wafers", "kids": "Bini bars", "packs": "Value packs"}
NUMERIC = {
    "value", "mrp", "price", "weight", "protein", "kcal", "sugar", "year", "usd_million", "rate",
    "budget", "cpm", "ctr", "conversion", "frequency", "start", "end",
}
PERCENT = {"returns", "tax", "wastage", "share", "mix", "trade", "promo", "commission", "ctr", "conversion", "rate"}
POSITIVE = {"frequency", "quantity", "cpm", "weight", "protein", "usd_million"}


def records():
    return list(ResearchRecord.objects.values(*RECORD_FIELDS))


def filters_from(payload, products, items, segments):
    if not isinstance(payload, dict):
        raise ValidationError("Filters must be an object.")
    options = {"sku": {p["id"] for p in products}, "kind": KINDS, "segment": segments,
               "channel": {r["key"] for r in items if r["group"] == "channel"}, "classification": CLASSIFICATIONS}
    result = {}
    for field, value in payload.items():
        if field not in {*options, "from", "to"} or not isinstance(value, str):
            raise ValidationError("Unsupported filter.")
        if not value:
            continue
        if field in options and value not in options[field]:
            raise ValidationError(f"Unknown {field} filter.")
        if field in ("from", "to"):
            try:
                if not re.fullmatch(r"\d{4}-\d{2}", value):
                    raise ValueError
                date.fromisoformat(value + "-01")
            except ValueError:
                raise ValidationError("Enter a month in YYYY-MM format.") from None
        result[field] = value
    if result.get("from", "") > result.get("to", "9999-12"):
        raise ValidationError("The start month must be before the end month.")
    return result


def market_data(items, projected, case):
    market = {row["key"]: row["data"] for row in items if row["group"] in ("market", "driver")}
    first, last = market["india-2024"], market["india-2030"]
    start, stop, value, target = first["year"], last["year"], dec(first["usd_million"]), dec(last["usd_million"])
    years = range(start, stop + 1)
    points = [{"name": str(year), "size": value * (target / value) ** (Decimal(year - start) / (stop - start)),
               "classification": "benchmark" if year in (start, stop) else "calculated"} for year in years]
    fx = case_value(market["fx"]["value"], case)
    sam_share = case_value(market["sam"]["value"], case) / 100
    tam = value * 1_000_000 * fx
    sam = tam * sam_share
    rivals = []
    for row in items:
        if row["group"] != "competitor":
            continue
        data = row["data"]
        price = dec(data["price"]) if data["price"] is not None else None
        rivals.append({"key": row["key"], "name": row["label"], **data,
                       **{key: dec(data[key]) if data[key] is not None else None
                          for key in ("mrp", "price", "weight", "protein", "kcal", "sugar")},
                       "price_protein": ratio(price, dec(data["protein"])) if price is not None and data["protein"] else None,
                       "price_weight": ratio(price * 100, dec(data["weight"])) if price is not None and data["weight"] else None})
    return {"points": points, "tam": tam, "sam": sam, "som": projected,
            "samShare": sam_share, "somShare": ratio(projected, sam), "fx": fx,
            "cagr": market["india-cagr"]["rate"], "competitors": rivals}


def actual_data(filters, products):
    qs = ActualObservation.objects.all()
    for field in ("sku", "channel", "segment"):
        if filters.get(field):
            qs = qs.filter(**{field: filters[field]})
    if filters.get("kind"):
        qs = qs.filter(sku__in=[p["id"] for p in products if p["kind"] == filters["kind"]])
    if filters.get("from"):
        qs = qs.filter(date__gte=filters["from"] + "-01")
    if filters.get("to"):
        year, month = map(int, filters["to"].split("-"))
        if (year, month) != (9999, 12):
            qs = qs.filter(date__lt=date(year + int(month == 12), month % 12 + 1, 1))
    product_kinds = {product["id"]: product["kind"] for product in products}
    rows = []
    for row in qs.values():
        row["month"] = row["date"].isoformat()[:7]
        row["kind"] = product_kinds.get(row["sku"], "Archived SKU")
        row["gross"] = row["revenue"] - row["cogs"]
        row["contribution"] = row["gross"] - row["channel_cost"]
        row["profit"] = row["contribution"] - row["marketing"] - row["fixed"]
        rows.append(row)
    summary = totals(rows)
    for name in ("discount", "returns", "tax", "customers", "paid_customers", "repeat", "working_capital"):
        summary[name] = None
    summary.update(aov=ratio(summary["revenue"], summary["orders"]), gross_margin=ratio(summary["gross"], summary["revenue"]),
                   margin=ratio(summary["contribution"], summary["revenue"]))
    return {"summary": summary if rows else {}, "count": len(rows), "months": collect(rows, "month"),
            "channels": collect(rows, "channel"), "categories": collect(rows, "kind"), "skus": collect(rows, "sku")}


def checked_record(item, payload):
    if not isinstance(payload, dict):
        raise ValidationError("Supply a research record.")
    label = payload.get("label")
    data = payload.get("data")
    if not isinstance(label, str) or not label.strip() or len(label) > 160:
        raise ValidationError("Enter a label between 1 and 160 characters.")
    if not isinstance(data, dict) or set(data) != set(item.data):
        raise ValidationError("Keep all existing fields when editing a record.")
    def check(field, new, old, in_values=False):
        if isinstance(old, dict):
            if not isinstance(new, dict) or set(old) != set(new):
                raise ValidationError(f"Keep every existing option for {field}.")
            return {key: check(field if key in CASES else key, value, old[key], True)
                    for key, value in new.items()}
        if isinstance(old, list):
            if not isinstance(new, list) or len(new) > 20 or not all(isinstance(term, str) and len(term) <= 90 for term in new):
                raise ValidationError(f"Use a list of source IDs for {field}.")
            if field == "sources" and ResearchRecord.objects.filter(key__in=set(new), group="source").count() != len(set(new)):
                raise ValidationError("Choose existing source IDs.")
            return new
        numeric = in_values or field in NUMERIC
        if numeric:
            if new is None and item.group == "competitor":
                return None
            number = dec(new)
            if not 0 <= number <= 1_000_000_000 or (field in POSITIVE and number <= 0):
                raise ValidationError(f"Enter a supported value for {field}.")
            if field in PERCENT and number > 100:
                raise ValidationError(f"{field} must be between 0% and 100%.")
            if field in ("start", "end", "year"):
                if number != int(number) or not (1 <= number <= 90 if field != "year" else 1900 <= number <= 2200):
                    raise ValidationError(f"Enter a valid whole number for {field}.")
                return int(number)
            if field == "value" and item.key in {"dedup", "coupon_use", "repeat", "shipping_tax", "payment_fee", "sam", "growth"} and number > 100:
                raise ValidationError(f"{item.label} must be between 0% and 100%.")
            if (field == "quantity" or field == "value" and item.key in {"capacity", "organic"}) and number != int(number):
                raise ValidationError(f"Enter a whole number for {item.label}.")
            if old is not None and dec(old) == number:
                return old
            return str(number)
        if not isinstance(new, str) or len(new) > 2500:
            raise ValidationError(f"Enter text up to 2,500 characters for {field}.")
        if field == "url":
            URLValidator(schemes=["https", "http"])(new)
        return new
    cleaned = {key: check(key, value, item.data[key]) for key, value in data.items()}
    if item.group == "campaign" and cleaned["start"] > cleaned["end"]:
        raise ValidationError("Campaign end day must follow the start day.")
    if item.group == "market" and "year" in cleaned and cleaned["year"] != item.data["year"]:
        raise ValidationError("Keep the reference year associated with this published benchmark.")
    if item.group == "driver" and item.key == "fx" and any(dec(v) <= 0 for v in cleaned["value"].values()):
        raise ValidationError("The exchange rate must be positive.")
    return label.strip(), cleaned

