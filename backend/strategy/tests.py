import csv
import io
import json
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import Client, TestCase
from openpyxl import Workbook, load_workbook

from .analysis import records
from .catalogue import catalogue
from .finance import CASES, D, calculate, money, unit
from .models import ActualObservation, ResearchRecord, SurveyResponse
from .reports import ACTUAL_HEADERS

ROOT = "/api/admin/strategy/"


def survey_file():
    buffer = io.BytesIO()
    book = Workbook()
    ws = book.active
    ws.title = "Form_Responses"
    ws.append(["Index", *[f"Question {i}" for i in range(1, 24)]])
    row = [17, "College student", *([None] * 4), "During travel, flights, or trekking, Home", *([None] * 16), "Literal, open feedback"]
    ws.append(row)
    duplicate = book.create_sheet("Sheet2")
    duplicate.append(["Ignore this tab"])
    book.save(buffer)
    return SimpleUploadedFile("survey.xlsx", buffer.getvalue())


class StrategyTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        users = get_user_model().objects
        cls.staff = users.create_superuser(email="planner@example.test", password="Test-Forecast-Account-55")
        cls.other = users.create_superuser(email="other-planner@example.test", password="Other-Planner-Password-55")
        cls.customer = users.create_user(email="customer@example.test", password="Demo-Customer-Account-55")
        call_command("populate_strategy", skip_survey=True, stdout=io.StringIO())

    def setUp(self):
        self.browser = Client(enforce_csrf_checks=True)
        self.browser.force_login(self.staff)

    def write(self, path, body, method="post", multipart=False):
        csrf = self.browser.get("/api/session/").json()["csrfToken"]
        params = {} if multipart else {"content_type": "application/json"}
        return getattr(self.browser, method)(ROOT + path, body if multipart else json.dumps(body), HTTP_X_CSRFTOKEN=csrf, **params)

    def test_staff_csrf_and_no_cache(self):
        self.assertEqual(self.browser.get(ROOT).status_code, 200)
        self.assertIn("no-store", self.browser.get(ROOT + "survey/")["Cache-Control"])
        self.assertEqual(self.browser.post(ROOT + "analysis/", {}, content_type="application/json").status_code, 403)
        for user in (self.customer, None):
            if user:
                self.browser.force_login(user)
            else:
                self.browser.logout()
            for path in ("", "survey/", "template/actual/xlsx/", "scenarios/"):
                self.assertEqual(self.browser.get(ROOT + path).status_code, 403)

    def test_financial_identities_scenarios_and_filters(self):
        products, promo = catalogue()
        results = [calculate(records(), products, promo, case, {}) for case in CASES]
        self.assertEqual(len(products), 18)
        self.assertEqual(len(results[1]["pairs"]), 18 * 11)
        self.assertEqual(len(results[1]["months"]), 12)
        self.assertLess(results[0]["summary"]["revenue"], results[1]["summary"]["revenue"])
        self.assertLess(results[1]["summary"]["revenue"], results[2]["summary"]["revenue"])
        for model in results:
            m = model["summary"]
            self.assertIsInstance(m["revenue"], Decimal)
            self.assertEqual(money(m["revenue"] - m["cogs"]), money(m["gross"]))
            self.assertEqual(money(m["gross"] - m["channel_cost"]), money(m["contribution"]))
            self.assertEqual(money(m["contribution"] - m["marketing"] - m["fixed"]), money(m["profit"]))
            for dimension in ("months", "quarters", "skus", "channels", "categories", "monthlySkus"):
                self.assertEqual(money(sum(row["profit"] for row in model[dimension])), money(m["profit"]))
                self.assertEqual(sum(row["orders"] for row in model[dimension]), m["orders"])
            self.assertEqual(money(sum(row["marketing"] for row in model["months"][:3])), money(model["campaignTotal"]["spend"]))
        model = results[1]
        filtered = calculate(records(), products, promo, "base", {"sku": "biscoff-cheesecake", "channel": "d2c"})
        self.assertEqual(len(filtered["pairs"]), 1)
        self.assertEqual(model["unitDecision"]["current"], filtered["unitDecision"]["current"])
        self.assertTrue(all(line["conversions"] <= line["clicks"] <= line["impressions"] for line in model["campaign"]))

    def test_d2c_checkout_thresholds(self):
        products, promo = catalogue()
        result = calculate(records(), products, promo, "base", {})
        cost = result["unitDecision"]["costs"]
        terms = next(row for row in result["channelTerms"] if row["key"] == "d2c")
        sku = products[0]
        for price, expected_discount, expected_shipping in (("298", False, True), ("299", True, True), ("499", True, False)):
            values = unit(sku, terms, cost, promo, lambda _key: D("10"), {}, price=D(price), quantity=1)
            self.assertEqual(values["discount"] > 0, expected_discount)
            self.assertEqual(values["shipping_income"] > 0, expected_shipping)

    def test_overrides_save_and_storefront_isolation(self):
        baseline = self.browser.get("/api/catalogue/").json()
        bad = self.write("analysis/", {"overrides": {"selling_price": -1}})
        self.assertEqual(bad.status_code, 400)
        result = self.write("analysis/", {"simulate": True, "overrides": {"selling_price": 110}}).json()
        self.assertNotEqual(result["summary"]["profit"], result["baseline"]["profit"])
        self.assertEqual(len(result["sensitivity"]), 3)
        saved = self.write("scenarios/", {"name": "Trial basket", "overrides": {"quantity": 8}})
        self.assertEqual(saved.status_code, 200)
        self.assertEqual(self.browser.get(ROOT + "scenarios/").json()["scenarios"][0]["name"], "Trial basket")
        self.browser.force_login(self.other)
        self.assertEqual(self.browser.get(ROOT + "scenarios/").json()["scenarios"], [])
        self.assertEqual(baseline, self.browser.get("/api/catalogue/").json())

    def test_xlsx_sheet_dedup_commas_and_exclusion(self):
        result = self.write("import/survey/", {"file": survey_file()}, multipart=True)
        self.assertEqual(result.status_code, 200, result.content)
        self.assertEqual(result.json()["added"], 1)
        self.assertEqual(self.write("import/survey/", {"file": survey_file()}, multipart=True).json()["added"], 0)
        row = SurveyResponse.objects.get()
        self.assertEqual(len(row.answers), 23)
        self.assertEqual(row.answers["6"], ["During travel, flights, or trekking", "Home"])
        self.assertEqual(row.answers["23"], "Literal, open feedback")
        data = self.browser.get(ROOT + "survey/?x=1&y=6").json()
        self.assertEqual(data["count"], 1)
        self.assertEqual(len(data["crossTab"]), 2)
        self.assertEqual(self.write(f"survey/{row.id}/", {"excluded": True, "reason": "Test response"}, "put").status_code, 200)
        self.assertEqual(self.browser.get(ROOT + "survey/").json()["count"], 0)

    def test_actuals_and_report_exports(self):
        buffer = io.StringIO()
        writer = csv.writer(buffer)
        writer.writerow(ACTUAL_HEADERS)
        writer.writerow(("test-row", "2027-02-18", "biscoff-cheesecake", "d2c", "fitness", 1, 2, 120, 40, 14, 10, 4, "Fixture"))
        raw = buffer.getvalue().encode()
        for expected in (1, 0):
            result = self.write("import/actual/", {"file": SimpleUploadedFile("actual.csv", raw)}, multipart=True)
            self.assertEqual(result.status_code, 200, result.content)
            self.assertEqual(result.json()["added"], expected)
        self.assertEqual(ActualObservation.objects.count(), 1)
        filters = {"classification": "actual", "from": "2027-02", "to": "2027-02"}
        result = self.write("analysis/", {"filters": filters}).json()
        self.assertEqual(result["actual"]["summary"]["profit"], 52)
        self.assertNotEqual(result["summary"]["revenue"], 120)
        for encoding, prefix in (("csv", b"\xef\xbb\xbf"), ("xlsx", b"PK"), ("pdf", b"%PDF")):
            report = self.write("export/" + encoding + "/", {"filters": filters})
            self.assertEqual(report.status_code, 200, report.content[:250])
            self.assertTrue(report.content.startswith(prefix))
            if encoding == "xlsx":
                book = load_workbook(io.BytesIO(report.content), read_only=True)
                self.assertEqual(book.sheetnames, ["Summary", "Monthly", "SKU", "Channels"])
                self.assertEqual(book["Monthly"]["A2"].value, "2027-02")
                book.close()

    def test_seed_is_idempotent_and_retains_staff_edits(self):
        entry = ResearchRecord.objects.get(key="organic")
        entry.data["value"]["base"] = "800"
        saved = self.write("records/organic/", {"label": entry.label, "data": entry.data}, "put")
        self.assertEqual(saved.status_code, 200)
        count = ResearchRecord.objects.count()
        call_command("populate_strategy", skip_survey=True, stdout=io.StringIO())
        entry.refresh_from_db()
        self.assertEqual(entry.data["value"]["base"], "800")
        self.assertEqual(ResearchRecord.objects.count(), count)
        invalid = self.write("records/organic/", {"label": "Invalid", "data": {}}, "put")
        self.assertEqual(invalid.status_code, 400)

