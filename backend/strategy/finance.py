"""Forecast, campaign and SKU calculations. Monetary values stay Decimal until serialization."""

from collections import defaultdict
from datetime import date
from decimal import Decimal, InvalidOperation, ROUND_CEILING, ROUND_FLOOR, ROUND_HALF_UP

from django.conf import settings
from django.core.exceptions import ValidationError

D = Decimal
ZERO = D("0")
ONE = D("1")
CENT = D(".01")
CASES = ("conservative", "base", "optimistic")

CONTROLS = {
    "selling_price": ("Selling price", 1, 400, 89, "INR"),
    "manufacturing": ("Manufacturing per unit", 0, 80, 8, "INR"),
    "packaging": ("Packaging per unit", 0, 60, 5, "INR"),
    "tax": ("Output GST", 0, 40, 5, "%"),
    "discount": ("Extra price discount", 0, 60, 0, "%"),
    "commission": ("Channel commission", 0, 70, 0, "%"),
    "logistics": ("Fulfilment per order", 0, 250, 54, "INR"),
    "marketing_budget": ("Monthly marketing spend", 0, 300000, 30000, "INR"),
    "cac": ("Paid customer acquisition cost", 1, 2500, 280, "INR"),
    "conversion": ("Click-to-order conversion", 0, 25, 2.7, "%"),
    "monthly_sales": ("Monthly organic orders", 0, 100000, 550, "orders"),
    "quantity": ("Units per order", 1, 40, 5, "units"),
    "growth": ("Monthly organic growth", 0, 45, 8, "%"),
    "fixed": ("Monthly fixed expense", 0, 400000, 25000, "INR"),
}
SEGMENTS = {
    "fitness": ("Fitness regulars", D(".45")),
    "convenience": ("Convenience seekers", D(".35")),
    "explorers": ("Campus explorers", D(".15")),
    "family": ("Family shoppers", D(".05")),
}
COSTS = ("ingredients", "protein", "manufacturing", "packaging", "testing", "quality", "inbound", "warehouse")


def dec(value):
    try:
        result = D(str(value))
    except (InvalidOperation, ValueError, TypeError):
        raise ValidationError("Enter a valid number.") from None
    if not result.is_finite():
        raise ValidationError("Enter a finite number.")
    return result


def case_value(value, case):
    return dec(value.get(case, value.get("base", 0)) if isinstance(value, dict) else value)


def money(value):
    return value.quantize(CENT, rounding=ROUND_HALF_UP)


def ratio(a, b):
    return a / b if b else None


def integer(value):
    return int(value.to_integral_value(rounding=ROUND_HALF_UP))


def allocate(total, weights):
    """Largest remainder allocation keeps all child counts reconciled to their parent."""
    combined = sum(weights)
    if not combined or not total:
        return [0] * len(weights)
    exact = [D(total) * weight / combined for weight in weights]
    counts = [int(value.to_integral_value(rounding=ROUND_FLOOR)) for value in exact]
    ranking = sorted(range(len(weights)), key=lambda index: exact[index] - counts[index], reverse=True)
    for index in ranking[:total - sum(counts)]:
        counts[index] += 1
    return counts


def validated_overrides(values):
    if not isinstance(values, dict) or any(key not in CONTROLS for key in values):
        raise ValidationError("Choose supported simulator inputs.")
    result = {}
    for key, value in values.items():
        numeric = dec(value)
        label, minimum, maximum, _, _ = CONTROLS[key]
        if not minimum <= numeric <= maximum or (key in {"monthly_sales", "quantity"} and numeric != int(numeric)):
            raise ValidationError(f"{label} must be between {minimum} and {maximum}.")
        result[key] = numeric
    return result


def campaign_plan(records, case, driver, overrides):
    rows = []
    for record in records:
        values = record["data"]
        amount = case_value(values["budget"], case)
        cpm = case_value(values["cpm"], case)
        ctr = case_value(values["ctr"], case) / 100
        cvr = overrides.get("conversion", case_value(values["conversion"], case)) / 100
        if "marketing_budget" in overrides:
            amount *= overrides["marketing_budget"] * 3 / max(ONE, sum(case_value(row["data"]["budget"], case) for row in records))
        impressions = integer(amount / cpm * 1000) if cpm else 0
        reach = integer(D(impressions) / case_value(values["frequency"], case))
        clicks = integer(D(impressions) * ctr)
        conversions = integer(D(clicks) * cvr)
        unique_rate = driver("dedup") / 100
        if "cac" in overrides:
            conversions = min(clicks, integer(amount / overrides["cac"] / unique_rate)) if unique_rate else 0
        customers = integer(D(conversions) * unique_rate)
        rows.append({
            "key": record["key"], "name": record["label"], "phase": values["phase"], "channel": values["channel"],
            "start": values["start"], "end": values["end"], "spend": money(amount), "impressions": impressions,
            "reach": min(impressions, reach), "clicks": clicks, "conversions": conversions, "customers": customers,
            "cpm": ratio(amount * 1000, impressions), "cpc": ratio(amount, clicks), "ctr": ratio(clicks, impressions),
            "conversion": ratio(conversions, clicks), "cac": ratio(amount, customers), "method": values["method"],
        })
    return rows


def unit(product, channel, costs, promotion, driver, overrides, *, price=None, quantity=None):
    """Price is tax-inclusive. Channel deductions use retained taxable merchandise as their base."""
    price = product["price"] if price is None else price
    quantity = channel["quantity"] if quantity is None else D(quantity)
    price = dec(price)
    basket = price * quantity
    d2c = channel["key"] == "d2c"
    coupon = dec(promotion["discount"]) * driver("coupon_use") / 100 if d2c and basket >= promotion["minimum"] else ZERO
    discount = price * (coupon + overrides.get("discount", ZERO) / 100)
    sold = max(ZERO, price - discount)
    returns = sold * channel["returns"] / 100
    shipping_charge = dec(promotion["shipping"]) / quantity if d2c and basket < promotion["freeShipping"] else ZERO
    tax_rate = overrides.get("tax", costs["tax"]) / 100
    goods = (sold - returns) / (ONE + tax_rate)
    shipping_income = shipping_charge / (ONE + driver("shipping_tax") / 100)
    revenue = goods + shipping_income
    tax = sold - returns + shipping_charge - revenue
    manufactured = sum(costs[key] for key in COSTS if key not in {"inbound", "warehouse"})
    waste = (manufactured + costs["inbound"]) * costs["wastage"] / 100
    landed = manufactured + costs["inbound"] + waste
    fulfilment = overrides.get("logistics", channel["fulfilment"]) / quantity
    payment = ((sold + shipping_charge) * driver("payment_fee") / 100) if d2c else ZERO
    commission = goods * overrides.get("commission", channel["commission"]) / 100
    trade = goods * channel["trade"] / 100
    advertising = goods * channel["promo"] / 100
    return_handling = fulfilment * channel["returns"] / 100
    platform = channel["platform"] / quantity
    storage = channel["storage"] + costs["warehouse"]
    channel_cost = sum([commission, trade, advertising, fulfilment, payment, return_handling, platform, storage])
    gross = revenue - landed
    return {
        "price": price, "quantity": quantity, "discount": discount, "returns": returns, "tax": tax,
        "shipping_income": shipping_income, "revenue": revenue, "realization": revenue - channel_cost,
        "manufactured": manufactured, "landed": landed, "waste": waste, "gross": gross,
        "contribution": gross - channel_cost, "commission": commission, "trade": trade, "promo": advertising,
        "fulfilment": fulfilment, "payment": payment, "return_handling": return_handling, "platform": platform,
        "storage": storage, "channel_cost": channel_cost, "markup": ratio(price - landed, landed),
    }


def minimum_unit_price(product, terms, costs, promotion, driver, overrides, price, quantity):
    """Find the first price cent with positive contribution across promotion tiers."""
    upper = integer(max(D(500), price * 8) / CENT)
    thresholds = {1, upper + 1}
    if terms["key"] == "d2c":
        for amount in (promotion["minimum"], promotion["freeShipping"]):
            threshold = int((D(amount) / quantity / CENT).to_integral_value(rounding=ROUND_CEILING))
            if 1 < threshold <= upper:
                thresholds.add(threshold)
    cutoffs = sorted(thresholds)

    def contribution(cents):
        return unit(product, terms, costs, promotion, driver, overrides, price=cents * CENT,
                    quantity=quantity)["contribution"]

    for lower, stop in zip(cutoffs, cutoffs[1:]):
        if contribution(lower) > ZERO:
            return lower * CENT
        upper = stop - 1
        if contribution(upper) <= ZERO:
            continue
        while lower < upper:
            middle = (lower + upper) // 2
            if contribution(middle) > ZERO:
                upper = middle
            else:
                lower = middle + 1
        return lower * CENT
    return None


AMOUNTS = ("revenue", "discount", "returns", "tax", "cogs", "gross", "channel_cost", "contribution",
           "marketing", "fixed", "profit", "orders", "units", "customers", "paid_customers", "repeat", "working_capital")


def totals(rows):
    return {key: sum((row.get(key, ZERO) for row in rows), ZERO) for key in AMOUNTS}


def collect(rows, key):
    grouped = defaultdict(list)
    for row in rows:
        grouped[row[key]].append(row)
    return [{"name": name, **totals(items)} for name, items in grouped.items()]


def month_key(start, index):
    year, month = divmod(start.year * 12 + start.month - 1 + index, 12)
    return f"{year:04d}-{month + 1:02d}"


def calculate(records, products, promotion, case, filters, overrides=None, detail=True):
    overrides = overrides or {}
    groups = defaultdict(list)
    for record in records:
        groups[record["group"]].append(record)
    drivers = {record["key"]: record["data"]["value"] for record in groups["driver"]}

    def driver(key):
        return case_value(drivers[key], case)

    def amounts(record):
        return {key: case_value(value, case) for key, value in record["data"]["values"].items()}

    segment_weights = [case_value(drivers.get(f"segment-{key}", default), case) for key, (_, default) in SEGMENTS.items()]
    if not sum(segment_weights):
        segment_weights = [weight for _, weight in SEGMENTS.values()]
    segment_shares = [weight / sum(segment_weights) for weight in segment_weights]
    channels = [dict(amounts(item), key=item["key"], name=item["label"]) for item in groups["channel"]]
    costs = {item["key"]: amounts(item) for item in groups["cost"]}
    plan = campaign_plan(groups["campaign"], case, driver, overrides)
    promotions = sum((item["spend"] for item in plan), ZERO)
    paid_total = sum(item["customers"] for item in plan)
    start = date.fromisoformat(settings.STRATEGY_FORECAST_START)
    relevant_products = [product for product in products if not filters.get("kind") or product["kind"] == filters["kind"]]
    default_product = next((product for product in relevant_products if product["id"] == "biscoff-cheesecake"),
                           next(iter(relevant_products), {}))
    selected_sku = filters.get("sku") or default_product.get("id")
    selected_channel = filters.get("channel") or "d2c"
    pairs = []
    for channel in channels:
        for product in products:
            product_costs = dict(costs.get(product["id"], costs[product["kind"]]))
            if product["id"] == selected_sku:
                for field in ("manufacturing", "packaging"):
                    product_costs[field] = overrides.get(field, product_costs[field])
            deal_overrides = {key: value for key, value in overrides.items() if
                              (key in {"tax", "discount"} and product["id"] == selected_sku) or
                              (key in {"commission", "logistics"} and channel["key"] == selected_channel)}
            trial_price = overrides.get("selling_price") if product["id"] == selected_sku else None
            quantity = overrides.get("quantity") if channel["key"] == selected_channel else None
            economics = unit(product, channel, product_costs, promotion, driver, deal_overrides, price=trial_price, quantity=quantity)
            pairs.append({
                "sku": product["id"], "name": product["name"], "kind": product["kind"],
                "channel": channel["key"], "channelName": channel["name"],
                "weight": max(ZERO, channel["share"] * product_costs["mix"]),
                "costs": product_costs, "terms": channel, "unit": economics,
            })
    weights = [pair["weight"] for pair in pairs]
    total_weight = sum(weights, ZERO)
    channel_weight = defaultdict(lambda: ZERO)
    for pair in pairs:
        channel_weight[pair["channel"]] += pair["weight"]
    fixed = overrides.get("fixed", driver("fixed"))
    initial = driver("investment")
    growth = overrides.get("growth", driver("growth")) / 100
    organic_orders = overrides.get("monthly_sales", driver("organic"))
    repeat_rate = driver("repeat") / 100
    customers_before = 0
    full_rows = []

    for month in range(12):
        key = month_key(start, month)
        if month < 3:
            monthly_ads = sum((row["spend"] * D(max(0, min(row["end"], (month + 1) * 30) - max(row["start"], month * 30 + 1) + 1)) / (row["end"] - row["start"] + 1) for row in plan), ZERO)
            paid = sum((D(row["customers"]) * max(0, min(row["end"], (month + 1) * 30) - max(row["start"], month * 30 + 1) + 1) / (row["end"] - row["start"] + 1) for row in plan), ZERO)
        else:
            monthly_ads = overrides.get("marketing_budget", driver("marketing_monthly"))
            cac = overrides.get("cac") or (promotions / paid_total if paid_total else ZERO)
            paid = monthly_ads / cac if cac else ZERO
        organic = integer(organic_orders * (ONE + growth) ** month)
        paid = integer(paid)
        repeat = integer(D(customers_before) * repeat_rate)
        order_count = min(organic + paid + repeat, integer(driver("capacity")))
        mix = allocate(order_count, [D(organic), D(paid), D(repeat)])
        customers_before = mix[0] + mix[1]
        order_weights = [allocate(number, weights) for number in mix]
        for index, pair in enumerate(pairs):
            economics = pair["unit"]
            organic_segments, paid_segments, repeat_segments = [
                allocate(values[index], segment_weights) for values in order_weights
            ]
            for segment_index, segment in enumerate(SEGMENTS):
                new_paid, new_organic, repeats = paid_segments[segment_index], organic_segments[segment_index], repeat_segments[segment_index]
                orders = new_paid + new_organic + repeats
                units = D(orders) * economics["quantity"]
                weight = ratio(pair["weight"], total_weight) or ZERO
                segment_share = segment_shares[segment_index]
                fixed_share = fixed * weight * segment_share
                paid_share = monthly_ads * (D(new_paid) / mix[1]) if mix[1] else monthly_ads * weight * segment_share
                revenue = economics["revenue"] * units
                landed = economics["landed"] * units
                contribution = economics["contribution"] * units
                terms = pair["terms"]
                listing_weight = ratio(pair["weight"], channel_weight[pair["channel"]]) or ZERO
                listing = terms["listing"] * listing_weight * segment_share if month == 0 else ZERO
                gross = revenue - landed
                full_rows.append({
                    "month": key, "sku": pair["sku"], "kind": pair["kind"], "channel": pair["channel"], "segment": segment,
                    "revenue": revenue, "orders": orders, "units": units, "cogs": landed, "gross": gross,
                    "contribution": contribution, "channel_cost": economics["channel_cost"] * units,
                    "marketing": paid_share, "fixed": fixed_share + listing, "profit": contribution - paid_share - fixed_share - listing,
                    "discount": economics["discount"] * units, "returns": economics["returns"] * units, "tax": economics["tax"] * units,
                    "customers": new_paid + new_organic, "paid_customers": new_paid, "repeat": repeats,
                    "working_capital": max(ZERO, (revenue * terms["settlement"] + landed * (driver("inventory_days") - driver("supplier_days"))) / 30),
                })

    rows = [row for row in full_rows if all(not filters.get(key) or row[key] == filters[key] for key in ("sku", "kind", "channel", "segment")) and
            (not filters.get("from") or row["month"] >= filters["from"]) and
            (not filters.get("to") or row["month"] <= filters["to"])]
    months = collect(rows, "month")
    cumulative = ZERO
    cash = -initial if not any(filters.get(key) for key in ("sku", "kind", "channel", "segment", "from")) else ZERO
    previous_wc = ZERO
    for month in months:
        cumulative += month["profit"]
        wc_change = month["working_capital"] - previous_wc
        month["cash_flow"] = month["profit"] - wc_change
        cash += month["cash_flow"]
        month["cash"] = cash
        month["cumulative"] = cumulative
        period = month["name"]
        month["quarter"] = f"{period[:4]} Q{(int(period[5:7]) - 1) // 3 + 1}"
        previous_wc = month["working_capital"]
    summary = totals(rows)
    summary["working_capital"] = max((month["working_capital"] for month in months), default=ZERO)
    quarters = collect(months, "quarter")
    for quarter in quarters:
        quarter["cash_flow"] = sum((month["cash_flow"] for month in months if month["quarter"] == quarter["name"]), ZERO)
        quarter["working_capital"] = max((month["working_capital"] for month in months if month["quarter"] == quarter["name"]), default=ZERO)
    unit_contribution = ratio(summary["contribution"] - summary["marketing"], summary["units"])
    breakeven_units = (summary["fixed"] / unit_contribution).to_integral_value(rounding=ROUND_CEILING) if unit_contribution and unit_contribution > 0 else None
    aov = ratio(summary["revenue"], summary["orders"])
    cac = ratio(summary["marketing"], summary["paid_customers"])
    ltv = ((summary["contribution"] / summary["customers"]) if summary["customers"] else None)
    attributed = (aov or ZERO) * summary["paid_customers"]
    metrics = {
        **summary, "aov": aov, "cac": cac, "ltv": ltv, "ltv_cac": ratio(ltv or ZERO, cac) if ltv is not None and cac else None,
        "roas": ratio(attributed, summary["marketing"]), "attributed": attributed,
        "marketing_roi": ratio((ratio(summary["contribution"], summary["orders"]) or ZERO) * summary["paid_customers"] - summary["marketing"], summary["marketing"]),
        "repeat_rate": ratio(summary["repeat"], summary["orders"]),
        "gross_margin": ratio(summary["gross"], summary["revenue"]),
        "margin": ratio(summary["contribution"], summary["revenue"]),
        "breakeven_units": breakeven_units,
        "breakeven_revenue": breakeven_units * summary["revenue"] / summary["units"] if breakeven_units is not None and summary["units"] else None,
        "safety": ratio(summary["units"] - breakeven_units, summary["units"]) if breakeven_units is not None else None,
        "operating_breakeven": next((m["name"] for m in months if m["cumulative"] >= ZERO and m["orders"]), None),
        "recovery": next((m["name"] for m in months if m["cash"] >= ZERO and m["orders"]), None),
        "cash": cash, "investment": initial,
    }
    result = {"summary": metrics, "months": months, "quarters": quarters}
    if not detail:
        return result

    per_pair = [{"sku": item["sku"], "name": item["name"], "kind": item["kind"], "channel": item["channel"],
                 "channelName": item["channelName"], **item["unit"]} for item in pairs if
                 (not filters.get("sku") or item["sku"] == filters["sku"]) and
                 (not filters.get("kind") or item["kind"] == filters["kind"]) and
                 (not filters.get("channel") or item["channel"] == filters["channel"])]
    anchor = next((pair for pair in pairs if pair["sku"] == selected_sku and pair["channel"] == selected_channel), None)
    alternatives = []
    anchor_costs = {}
    if anchor:
        product = next(product for product in products if product["id"] == anchor["sku"])
        terms, anchor_costs = anchor["terms"], anchor["costs"]
        for quantity in (1, 2, 3, 4, 5, 6, 8, 10, 12, 16):
            values = unit(product, terms, anchor_costs, promotion, driver, overrides, price=anchor["unit"]["price"], quantity=quantity)
            acquisition = overrides.get("cac", cac or ZERO)
            alternatives.append({"quantity": quantity, "basket": values["price"] * quantity,
                                 "contribution": values["contribution"] * quantity,
                                 "after_cac": values["contribution"] * quantity - acquisition,
                                 "coupon": terms["key"] == "d2c" and values["price"] * quantity >= promotion["minimum"],
                                 "free_shipping": terms["key"] == "d2c" and values["price"] * quantity >= promotion["freeShipping"]})
        minimum = minimum_unit_price(product, terms, anchor_costs, promotion, driver, overrides,
                                     anchor["unit"]["price"], anchor["unit"]["quantity"])
        result["unitDecision"] = {"name": anchor["name"], "channel": anchor["channelName"], "sku": anchor["sku"],
                                  "minimum_price": minimum, "maximum_discount": max(ZERO, ONE - minimum / anchor["unit"]["price"]) if minimum is not None else None,
                                  "current": anchor["unit"], "costs": anchor_costs, "bundles": alternatives}
    marketing_aov = (ratio(sum((row["revenue"] for row in full_rows), ZERO), sum(row["orders"] for row in full_rows)) or ZERO)
    for row in plan:
        row["revenue"] = money(row["customers"] * marketing_aov)
        row["roas"] = ratio(row["revenue"], row["spend"])
    month_skus = [dict(item, month=month) for month in sorted({row["month"] for row in rows})
                  for item in collect([row for row in rows if row["month"] == month], "sku")]
    channel_results = collect(rows, "channel")
    for line in channel_results:
        channel_months = collect((row for row in rows if row["channel"] == line["name"]), "month")
        line["working_capital"] = max((month["working_capital"] for month in channel_months), default=ZERO)
        contribution = ratio(line["contribution"] - line["marketing"], line["units"])
        line["breakeven_units"] = (line["fixed"] / contribution).to_integral_value(rounding=ROUND_CEILING) if contribution and contribution > 0 else None
    result.update({
        "pairs": per_pair, "skus": collect(rows, "sku"), "channels": channel_results,
        "categories": collect(rows, "kind"), "campaign": plan, "monthlySkus": month_skus,
        "campaignTotal": {"spend": promotions, "impressions": sum(r["impressions"] for r in plan), "clicks": sum(r["clicks"] for r in plan),
                          "customers": paid_total, "cac": ratio(promotions, paid_total), "revenue": sum((r["revenue"] for r in plan), ZERO)},
        "channelTerms": channels,
    })
    return result

