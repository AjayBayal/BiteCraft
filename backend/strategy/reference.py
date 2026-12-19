"""Reproducible public-evidence and planning inputs. No business actuals are seeded."""

RESEARCH_DATE = "2026-12-19"


def cases(low, base=None, high=None):
    return {"conservative": low, "base": low if base is None else base, "optimistic": low if high is None else high}


def record(group, key, label, classification="assumption", **data):
    return {"group": group, "key": key, "label": label, "classification": classification, "data": data}


def source(key, label, url, published, note, category="research"):
    return record("source", key, label, category, url=url, published=published, researched=RESEARCH_DATE,
                  method=note, status="Public source reviewed")


SOURCES = [
    source("market-gvr", "Grand View Research · India protein bar market",
           "https://www.grandviewresearch.com/horizon/outlook/protein-bar-market/india", "2024 base · 2030 outlook",
           "Broad India category including sports and meal-replacement bars. Public page reports 2024 and 2030 endpoints. Detailed historical series is not public.", "benchmark"),
    source("gst-schedule", "CBIC · Integrated Tax (Rate) Notification 09/2025",
           "https://www.courier.cbic.gov.in/advisory/2025/NOTIFICATION%20NO.%209_2025-INTEGRATED%20TAX%20%28RATE%29%20-1759486719.pdf",
           "2025-09-17", "Read the tariff schedule for headings 1904, 1905 and 2106 alongside amendments and the final formulation. Classification depends on the manufactured item."),
    source("gst-pib", "PIB · 56th GST Council rate recommendations",
           "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2163594&lang=2&reg=48", "2025-09-03",
           "Explains the reduction for bakery heading 1905. A Council release is cross-checked against the operative notification."),
    source("fssai-label", "FSSAI · Labelling and Display Regulations",
           "https://stg-old.fssai.gov.in/upload/uploadfiles/files/Comp_Labelling%20Display_Version%20VIII_09_09_2025.pdf",
           "2025-09-09", "Checklist reference for nutrition panel, allergens, net quantity, storage and license particulars."),
    source("fssai-claims", "FSSAI · Advertising and Claims Regulations",
           "https://www.fssai.gov.in/upload/uploadfiles/files/Compendium_Advertising_Claims_Regulations_16_11_2021.pdf",
           "2021 compilation", "Check current amendments and Schedule I claim conditions before label release. Protein targets are unsigned development targets."),
    source("no-label", "Supplier · Grainyday contract manufacturing",
           "https://www.indiamart.com/grainyday-nutraceuticals/aboutus.html", "Undated listing",
           "Indian contract bar manufacturing availability. No binding cost, MOQ, certification or production agreement for BiteCraft.", "benchmark"),
    source("whey-quote", "Supplier listing · WPC 80",
           "https://www.indiamart.com/proddetail/whey-protein-concentrate-wpc-80-2858604774973.html", "Observed listing",
           "Public ₹2,500/kg asking price for a particular supplier listing. Model assumes lower blended protein cost and needs industrial quotations.", "benchmark"),
    source("whey-alternatives", "Supplier listings · WPC and dairy ingredient bids",
           "https://www.nitatrade.in/whey-protein.html", "Observed listing",
           "Indicative ingredient grades and availability. Verified contract price and sensory equivalence are pending.", "benchmark"),
    source("packworkz", "Packworkz · Protein bar packaging",
           "https://packworkz.com/packaging/protein-bars", "Observed supplier listing",
           "Indicative flow-wrap film from ₹166.50/kg at 250 kg minimum and folding cartons from ₹15.50/unit, before print setup, conversion loss, transport and taxes.", "benchmark"),
    source("shiprocket", "Shiprocket · Public parcel pricing",
           "https://support.shiprocket.in/support/solutions/articles/152000000250-what-are-the-available-plans-in-shiprocket-and-which-one-would-be-the-most-suitable-for-my-shipping-n",
           "Observed pricing", "Basic starting rate ₹24.58 per 500 g excluding tax. Planning fulfilment includes higher distance mix plus pick-and-pack.", "benchmark"),
    source("razorpay", "Razorpay · Payment gateway fees",
           "https://razorpay.com/blog/razorpay-payment-gateway-pricing-explained", "2026",
           "Standard domestic 2% plus applicable tax. The D2C model uses 2.36% of chargeable checkout value before available credits.", "benchmark"),
    source("quick-commerce-et", "The Economic Times · Quick-commerce seller fees",
           "https://economictimes.indiatimes.com/tech/startups/blinkit-zepto-hike-commissions-to-boost-per-order-earnings/articleshow/118766497.cms",
           "2025-03", "Reporting indicates roughly 30–35% combined platform share with ancillary fees in the cited examples. Contracts differ.", "benchmark"),
    source("amazon-rates", "Amazon India · Seller pricing",
           "https://sell.amazon.in/fees-and-pricing", "Observed rate card",
           "Referral fees vary by category and selling-price bracket. Closing and fulfilment are estimated for the BiteCraft basket pending seller quotations."),
    source("flipkart-zero", "Flipkart · Eligible zero-commission listings",
           "https://stories.flipkart.com/announcement/flipkart-launches-zero-commission-model-for-products-below-rs-1-000-strengthens-seller-success-with-unmatched-supply-chain-reliability-and-technology",
           "2025-11-14", "Eligible products below ₹1,000 can qualify. Logistics, fixed or return fees still apply. Check seller eligibility and product bracket."),
    source("flipkart-rates", "Flipkart · Platform fee schedule", "https://seller.flipkart.com/fees-and-commission",
           "Observed rate card", "Settlement, shipping and fixed charges depend on eligibility, route and seller account.", "benchmark"),
    source("ads", "Digital Scholar · India ad cost benchmarks",
           "https://digitalscholar.in/wp-content/uploads/2026/12/india-ad-cost-benchmarks-2026-report.pdf",
           "2026 edition", "Directional agency benchmark. Model CPM, CTR and conversion are campaign-level planning ranges.", "benchmark"),
    source("ads-d2c", "AdsSarthi · India D2C ad benchmarks",
           "https://adssarthi.com/blog/d2c-performance-marketing-benchmarks-india-2026.html", "2026",
           "Directional rates vary by creative and audience. Use actual spend and settled orders to recalibrate.", "benchmark"),
    source("creators", "Kofluence · Decoding Influence",
           "https://www.kofluence.com/the-2025-influencer-marketing-report/", "2025",
           "Indian creator spend context. Pilot budget assumes barter and smaller fixed-fee local creator slots.", "benchmark"),
    source("twt", "The Whole Truth · Double Cocoa",
           "https://thewholetruthfoods.com/products/double-cocoa?category=all&sku_id=variant_01M4B2CQHW7GNK73WXPJGN0D7S",
           "Observed listing", "Use selected pack basis. Retail prices, format and nutrition can vary by variant."),
    source("twt-bigbasket", "BigBasket · The Whole Truth Pro Double Cocoa 67 g",
           "https://bbnow.bigbasket.com/pd/40297522/the-whole-truth-pro-20g-protein-bar-double-cocoa-no-added-sugar-67-g/",
           "Observed retail listing", "Single 67 g bar, ₹173 observed. Verify calorie and sugar units on the wrapper because the listing mixes serving descriptions."),
    source("rite", "RiteBite · Daily Choco Classic",
           "https://maxprotein.in/collections/everyday-fitness/products/ritebite-max-protein-daily-choco-classic-10g",
           "Observed listing", "Published ₹80 MRP and 10 g protein per bar. Availability varies."),
    source("yoga", "Zepto · Yoga Bar Chocolate Brownie",
           "https://www.zepto.com/pn/yogabar-20g-protein-bar-chocolate-brownie-high-energy-fibre/pvid/446d027d-133f-4458-b71e-cdb997cd7ab2",
           "Observed listing", "Marketplace snapshot. Use absolute quantities per 70 g bar and distinguish added from total sugars."),
    source("phab", "Phab · Mocha Nut Fudge",
           "https://www.getphab.com/products/phab-21g-protein-bar-mocha-nut-fudge",
           "Observed listing", "₹1,500 per 12 from the brand. Published 65 g bar contains 21 g protein, 243.2 kcal and 7.5 g total sugar."),
    source("mb", "MuscleBlaze · Choco Almond 20 g",
           "https://www.muscleblaze.com/sv/muscleblaze-protein-bar-20-gm-protein/SP-103442?navKey=VRNT-193678",
           "Observed listing", "Six-bar pack observed at ₹749 against ₹780 MRP. Dashboard compares normalized price per bar."),
    source("superyou", "SuperYou · Chocolate Protein Wafer",
           "https://superyou.in/products/chocolate-protein-wafer",
           "Observed listing", "Wafer-format competitor. Submitted nutrition fields use the matched single bar."),
    source("superyou-serving", "SuperYou · Wafer nutrition and serving size",
           "https://superyou.in/pages/superscience", "Observed brand page", "Brand reports a 40 g wafer, 190 kcal and 10 g protein. No added sugar is a separate claim from total sugars."),
]


def driver(key, label, unit, values, method, *sources):
    return record("driver", key, label, value=cases(*values), unit=unit, method=method, sources=list(sources))


DRIVERS = [
    driver("organic", "Month-one organic orders", "orders/month", (350, 690, 1100), "Pilot target for direct, trade and local activations before paid increment."),
    driver("growth", "Organic order growth", "% per month", (3, 8, 13), "Compound monthly growth against month-one volume. Capacity limits apply."),
    driver("repeat", "Prior month customer repeat", "%", (12, 20, 28), "One repeat order per returning prior-month new-customer cohort."),
    driver("capacity", "Monthly order capacity", "orders/month", (2300, 4200, 7000), "Conservative operational ceiling pending manufacturer lead times."),
    driver("dedup", "Unique paid customers", "% of attributed conversions", (70, 82, 91), "Discounts duplicate and returning campaign conversions."),
    driver("marketing_monthly", "Marketing after day 90", "INR/month", (22000, 30000, 45000), "Paid spend for months four through twelve.", "ads", "creators"),
    driver("fixed", "Fixed operating expenses", "INR/month", (34000, 25000, 23000), "Lean founder-operated plan. Covers platform, bookkeeping and operating overhead. Founder salary is excluded."),
    driver("inventory_days", "Inventory cover", "days", (38, 26, 19), "Target average on-hand coverage against landed COGS."),
    driver("supplier_days", "Supplier credit", "days", (0, 10, 18), "Offset manufacturer payables against inventory and receivables."),
    driver("investment", "Opening investment", "INR", (220000, 150000, 110000), "Opening setup and development cash outflow. Working capital is modeled separately."),
    driver("coupon_use", "BITE10 redemption on eligible orders", "%", (50, 30, 18), "Expected redemption only when the original subtotal reaches the live coupon threshold."),
    driver("payment_fee", "D2C processing fees", "% of checkout value", (2.7, 2.36, 2.0), "Standard 2% plus GST benchmark before assumed fee adjustments.", "razorpay"),
    driver("shipping_tax", "GST assumption on shipping income", "%", (18, 18, 18), "Standalone proxy. Review composite-supply treatment with a tax adviser.", "gst-schedule"),
    driver("fx", "Market model exchange rate", "INR/USD", (85, 89, 93), "Fixed planning conversion only. Market source denominated in USD."),
    driver("sam", "Serviceable share of India TAM", "%", (1, 2, 4), "Editable channel and geography planning assumption. Anchor Jaipur plus selected regional and online customers.", "market-gvr"),
    driver("segment-fitness", "Forecast mix · fitness regulars", "mix weight", (45, 45, 45), "Relative order mix weight. All four segment values are normalized to 100%."),
    driver("segment-convenience", "Forecast mix · convenience seekers", "mix weight", (35, 35, 35), "Relative order mix weight. All four segment values are normalized to 100%."),
    driver("segment-explorers", "Forecast mix · campus explorers", "mix weight", (15, 15, 15), "Relative order mix weight. All four segment values are normalized to 100%."),
    driver("segment-family", "Forecast mix · family shoppers", "mix weight", (5, 5, 5), "Relative order mix weight. All four segment values are normalized to 100%."),
]

COST_FIELDS = ("ingredients", "protein", "manufacturing", "packaging", "testing", "quality", "inbound", "warehouse")
COST_DEFAULTS = {
    "bars": ([12, 16, 7.5, 3.8, 1.1, .7, 1.3, .7], 5.3, 3.8),
    "wafers": ([7.4, 10, 5, 3.3, .8, .55, .9, .5], 5.2, 3.2),
    "kids": ([4.2, 3.6, 2.2, 1.65, .35, .2, .45, .25], 3.6, 3.0),
    "packs": ([42, 36, 22, 23.5, 3.5, 2.1, 4.5, 2], 8.6, 2.8),
}
SKU_ADJUST = {
    "biscoff-cheesecake": 1.04, "salted-caramel-brownie": .99, "kesar-pista-kulfi": 1.13,
    "gajar-ka-halwa": 1.03, "almond-cranberry": 1.09, "pistachio-chocolate": 1.17,
    "chocolate-lava": 1.02, "salted-caramel-lava": 1.04, "chocolate-vanilla": .96,
    "strawberry-chocolate": 1.01, "strawberry-cream": .99, "mango-cream": 1.02,
    "chocozoo": .99, "dinomunch": 1.01, "bonebuddy": .95, "vitapop": 1.02, "powermix": 1.06,
    "bini-value-pack": 1,
}


def cost_record(key, label, kind):
    components, mix, waste = COST_DEFAULTS[kind]
    factor = SKU_ADJUST.get(key, 1)
    values = {}
    for field, value in zip(COST_FIELDS, components):
        amount = value * (factor if field == "ingredients" else 1)
        values[field] = cases(round(amount * 1.22, 3), round(amount, 3), round(amount * .86, 3))
    values.update(mix=cases(mix), wastage=cases(waste + 2, waste, max(0, waste - 1)),
                  tax=cases(18, 5, 5) if kind != "wafers" else cases(5, 5, 5))
    hsn = "1905 candidate for wafers" if kind == "wafers" else "1904 / 2106 candidates. Confirm exact heading with final composition."
    return record("cost", key, label, values=values, kind=kind,
                  method="Provisional third-party cost build in INR per retail unit. Blended protein assumption requires quote, recipe and yield verification.",
                  hsn=hsn, sources=["no-label", "whey-quote", "whey-alternatives", "packworkz", "gst-schedule", "fssai-label"])


CHANNELS = [
    # key, name, mix, units/order, repeatable cost inputs per channel
    ("d2c", "D2C website", 32, 5, 0, 0, 57, 0, 0, 4, 1, 3, 0, ["shiprocket", "razorpay"]),
    ("blinkit", "Blinkit", 10, 3, 23, 0, 9, 2.7, 6, 5, 4, 18, 3600, ["quick-commerce-et"]),
    ("zepto", "Zepto", 7, 3, 22, 0, 9, 2.5, 6, 6, 4, 20, 3000, ["quick-commerce-et"]),
    ("instamart", "Swiggy Instamart", 6, 3, 20, 0, 10, 2.5, 6, 5, 4, 21, 3000, ["quick-commerce-et"]),
    ("amazon", "Amazon", 7, 5, 6, 0, 47, 1.5, 12, 6, 3, 10, 0, ["amazon-rates"]),
    ("flipkart", "Flipkart", 5, 5, 0, 0, 48, 1, 12, 6, 3, 12, 0, ["flipkart-zero", "flipkart-rates"]),
    ("retail", "General retail", 13, 12, 0, 29, 23, 1, 0, 4, 3, 21, 0, []),
    ("modern-trade", "Modern trade", 6, 12, 0, 35, 26, 1, 0, 6, 5, 38, 8000, []),
    ("gyms", "Gyms and studios", 7, 10, 0, 21, 18, .6, 0, 3, 3, 15, 0, []),
    ("cafes", "Cafes", 3, 9, 0, 24, 20, .7, 0, 4, 3, 15, 0, []),
    ("corporate", "Corporate sales", 4, 20, 0, 17, 40, .6, 0, 2, 2, 27, 0, []),
]


def channel_record(row):
    key, name, share, quantity, commission, trade, fulfilment, storage, platform, returns, promo, settlement, listing, sources = row
    values = dict(
        share=cases(share), quantity=cases(max(1, quantity - 1), quantity, quantity + 1),
        commission=cases(round(commission * 1.16, 4), commission, round(commission * .85, 4)),
        trade=cases(round(trade * 1.12, 4), trade, round(trade * .90, 4)),
        fulfilment=cases(round(fulfilment * 1.2, 4), fulfilment, round(fulfilment * .88, 4)),
        storage=cases(round(storage * 1.2, 4), storage, round(storage * .85, 4)),
        platform=cases(round(platform * 1.15, 4), platform, round(platform * .90, 4)),
        returns=cases(returns + 2, returns, max(0, returns - 1)),
        promo=cases(promo + 2, promo, max(0, promo - 1)),
        settlement=cases(settlement + 6, settlement, max(1, settlement - 3)),
        listing=cases(round(listing * 1.2, 4), listing, round(listing * .8, 4)),
    )
    return record("channel", key, name, values=values, sources=sources,
                  method="Indicative commission and combined retailer/distributor terms. Fulfilment and platform are INR/order, storage INR/unit, trade and returns percentages, listing an opening cost. Validate seller terms before launch.")


CAMPAIGNS = [
    ("meta-awareness", "Meta awareness videos", "Awareness", "Meta Ads", 1, 15, 9000, 95, 0.95, 1.4, 2.2),
    ("creators-awareness", "Jaipur micro-creators", "Awareness", "Influencers", 1, 15, 8500, 190, 1.0, 1.8, 1.6),
    ("meta-launch", "Meta launch and retargeting", "Launch", "Meta Ads", 16, 30, 16000, 130, 1.25, 2.8, 2.8),
    ("college-launch", "Campus sampling", "Launch", "College activation", 16, 30, 8500, 6800, 34, 14, 1.05),
    ("search-growth", "Intent-led search", "Acquisition & growth", "Google Ads", 31, 60, 16000, 480, 4.5, 4.1, 1.8),
    ("meta-growth", "Meta bundle acquisition", "Acquisition & growth", "Meta Ads", 31, 60, 16000, 145, 1.35, 3.0, 3.0),
    ("quick-growth", "In-app sponsored trials", "Acquisition & growth", "Quick-commerce ads", 31, 60, 12500, 190, 1.8, 3.5, 2.4),
    ("gym-growth", "Gym counter tasting", "Acquisition & growth", "Gym sampling", 31, 60, 8000, 8000, 38, 17, 1.1),
    ("crm-retention", "Bundle retargeting", "Retention & optimisation", "Meta Ads", 61, 90, 9000, 110, 1.85, 3.4, 3.1),
    ("office-retention", "Office pantry trials", "Retention & optimisation", "Corporate sampling", 61, 90, 6000, 10000, 40, 12, 1.0),
    ("retail-retention", "Counter tasting and QR offers", "Retention & optimisation", "Retail promotions", 61, 90, 7500, 5500, 25, 12, 1.15),
]


def campaign_record(row):
    key, name, phase, channel, start, end, budget, cpm, ctr, conversion, frequency = row
    offline = cpm >= 5000
    return record("campaign", key, name, phase=phase, channel=channel, start=start, end=end, budget=cases(budget * .8, budget, budget * 1.2),
                  cpm=cases(cpm * 1.22, cpm, cpm * .85), ctr=cases(ctr * .8, ctr, ctr * 1.18),
                  conversion=cases(conversion * .78, conversion, conversion * 1.22), frequency=cases(frequency),
                  sources=["creators"] if channel == "Influencers" else [] if offline else ["ads", "ads-d2c"],
                  method="Offline touch and QR-response estimates modeled through the same funnel. No measured impressions." if offline else
                  "Planning funnel uses spend divided by CPM, then impression-to-click and click-to-order rates.")


def competitor(key, label, sources, mrp, price, weight, protein, kcal=None, sugar=None, ingredients="Label verification pending", protein_source="Pending", note="Price observed on the linked listing. Actual availability varies."):
    return record("competitor", key, label, "research", sources=[sources] if isinstance(sources, str) else sources, mrp=mrp, price=price,
                  weight=weight, protein=protein, kcal=kcal, sugar=sugar, ingredients=ingredients,
                  protein_source=protein_source, method=note, researched=RESEARCH_DATE)


COMPETITORS = [
    competitor("whole-truth", "The Whole Truth · Pro Double Cocoa", ["twt", "twt-bigbasket"], None, 173, 67, 20, protein_source="Whey-based range", note="Retail snapshot for the 67 g single bar. Confirm the nutrition units from the pack before comparability."),
    competitor("ritebite", "RiteBite Max Protein · Daily Choco Classic", "rite", 80, 80, 50, 10, protein_source="Verify current wrapper"),
    competitor("yoga-bar", "Yoga Bar · Chocolate Brownie", "yoga", 125, 103, 70, 20.4, 323, 24.1, "Almond, date, cocoa, fibre and protein blend", "Whey and pea", "Marketplace 70 g serving. Total sugar is reported natural plus added sugars."),
    competitor("phab-bar", "Phab · Mocha Nut Fudge", "phab", None, 125, 65, 21, 243.2, 7.5, "Protein blend, dates, prebiotic fibre, cocoa and coffee", "Whey and pea isolates with soy granules", "Brand 12-pack divided by 12. Total sugars include naturally occurring sugars."),
    competitor("muscleblaze", "MuscleBlaze · Choco Almond", "mb", 130, "124.83", None, 20, protein_source="Verify flavour label", note="₹749 selling and ₹780 MRP per six. Both normalized per bar."),
    competitor("superyou-wafer", "SuperYou · Chocolate Protein Wafer", ["superyou", "superyou-serving"], 60, "52.50", 40, 10, 190, ingredients="Atta and jowar wafer with chocolate coating", note="Brand 10-pack prices normalized per wafer. Total sugars and precise protein source require wrapper verification."),
]

MARKET = [
    record("market", "india-2024", "India protein bar market · 2024 base", "benchmark", year=2024, usd_million=863.9,
           sources=["market-gvr"], method="Published model estimate. Broad sports and meal-replacement definition."),
    record("market", "india-2030", "India protein bar market · 2030 forecast", "benchmark", year=2030, usd_million=1266.9,
           sources=["market-gvr"], method="Published third-party forecast. Intermediate display values interpolate the endpoints."),
    record("market", "india-cagr", "Published India market CAGR", "benchmark", rate=6.6, interval="2025–2030",
           sources=["market-gvr"], method="Publisher's forecast growth rate. Displayed historical coverage is 2018–2023 without a public numerical series."),
]

STRATEGY = [
    record("strategy", "swot", "SWOT", strengths="18 SKU templates, adult bars at ₹89 and an affordable Bini trial format.",
           weaknesses="Third-party recipe yields, shelf life and market conversion remain unvalidated.",
           opportunities="Test texture and ingredient transparency locally and use bundles to absorb shipping.",
           threats="Quick-commerce fees, protein input volatility and established competitors.", sources=["market-gvr", "quick-commerce-et"]),
    record("strategy", "pestel", "PESTEL", political="GST schedule changes affect net realization.",
           economic="Price-sensitive trial and concentrated marketplace fees.",
           social="Survey sample includes many gym regulars and college students.",
           technology="Quick-commerce visibility and own-site checkout enable different baskets.",
           environmental="Validate wrapper barrier performance and discuss recyclability with converters.",
           legal="Confirm HSN, manufacturer paperwork, allergen statements and claim substantiation.", sources=["gst-schedule", "fssai-label"]),
    record("strategy", "forces", "Porter’s Five Forces", rivalry="High. Competing bars and wafers span ₹25–₹150+ formats.",
           entrants="Moderate. Contract manufacturing lowers entry barriers, while distribution and repeat purchase remain hard.",
           supplier="Moderate to high for consistent protein inputs and short packaging runs.",
           buyer="High. Buyers can switch easily and platforms negotiate fees.",
           substitutes="High. Yogurt, nuts, snacks and shakes compete for the same occasion.", sources=["no-label", "quick-commerce-et"]),
    record("strategy", "market-gap", "Market gap and positioning", opportunity="Test a more enjoyable texture at an accessible trial price.",
           action="Show protein per serving, the ingredient list and a clear difference between dessert-inspired bars, wafers and Bini.",
           validation="Prototype blind tasting and purchase follow-up. Q16–Q18 concern a different 50 g concept.", sources=["market-gvr"]),
    record("strategy", "jaipur-pilot", "Jaipur pilot and distribution roadmap", phase1="Days 1–30 · Ship through D2C and trial counters at gyms, campuses and selected cafés.",
           phase2="Days 31–60 · Add small general-retail placements in Vaishali Nagar, Malviya Nagar and Mansarovar. Track weekly sell-through.",
           phase3="Days 61–90 · Request quick-commerce terms, pilot only if unit contribution clears target after trade fees.",
           expansion="Expand into Ajmer and NCR after two replenishment cycles, positive contribution and reliable temperature handling.",
           inventory="Set reorder at weekly velocity × lead time plus one week of safety stock. Use FEFO and lot-level expiry control.",
           promotion="Offer tracked tasting vouchers before permanent retailer margin increases.", sources=["shiprocket", "quick-commerce-et"]),
    record("strategy", "product-framework", "Product levels and formulation status",
           core="An enjoyable snack occasion at a clear trial price.",
           actual="Individual visual mockup, flavour and target weight/protein from the storefront catalogue.",
           augmented="Flavour guidance, transparent ingredient information once validated, and an assorted Bini experience.",
           manufacturing="Third-party manufacturing and packaging to BiteCraft's proprietary recipe specification.",
           ingredients="Candidate families only. Evaluate cereal, dairy or plant protein, nuts and flavour combinations per concept with suppliers.",
           compliance="Pending recipe approval, accredited laboratory nutrition and shelf-life testing, allergen review, pack label and final HSN verification.",
           sources=["fssai-label", "fssai-claims", "no-label", "gst-schedule"]),
]


def seed_records(products):
    return [*SOURCES, *DRIVERS, *[cost_record(kind, kind.capitalize() + " fallback model", kind) for kind in COST_DEFAULTS],
            *[cost_record(item["id"], item["name"], item["kind"]) for item in products],
            *[channel_record(row) for row in CHANNELS], *[campaign_record(row) for row in CAMPAIGNS],
            *COMPETITORS, *MARKET, *STRATEGY]

