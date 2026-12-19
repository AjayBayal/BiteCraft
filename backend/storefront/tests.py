import json

from django.contrib.auth import get_user_model
from django.test import Client, TestCase, override_settings

from .models import Listing, Review


class StorefrontTests(TestCase):
    def setUp(self):
        self.browser = Client(enforce_csrf_checks=True)
        self.users = get_user_model()
        self.admin = self.users.objects.create_superuser(
            email="staff@example.test", password="Large-Orange-Example-87"
        )
        self.listing = {
            "slug": "mango-preview", "template": "mango-cream", "name": "Mango Preview",
            "description": "A draft listing used by the catalogue test.", "price": 75, "published": False,
        }

    def write(self, path, data=None, method="post"):
        token = self.browser.get("/api/session/").json()["csrfToken"]
        return getattr(self.browser, method)(
            path, data=json.dumps(data or {}), content_type="application/json", HTTP_X_CSRFTOKEN=token,
        )

    @override_settings(
        ALLOWED_HOSTS=["api.bitecraft.test", "store.bitecraft.test"],
        CSRF_TRUSTED_ORIGINS=["https://store.bitecraft.test"],
        SECURE_PROXY_SSL_HEADER=("HTTP_X_FORWARDED_PROTO", "https"),
        SECURE_SSL_REDIRECT=True,
        SESSION_COOKIE_SECURE=True,
        CSRF_COOKIE_SECURE=True,
    )
    def test_production_proxy_sign_in_and_admin_session(self):
        host = "api.bitecraft.test"
        origin = "https://store.bitecraft.test"
        browser = Client(enforce_csrf_checks=True, headers={"host": host, "x-forwarded-proto": "https"})
        session = browser.get("/api/session/")
        self.assertEqual(session.status_code, 200)
        self.assertTrue(session.cookies["csrftoken"]["secure"])
        self.assertTrue(session.cookies["csrftoken"]["httponly"])
        self.assertFalse(session.cookies["csrftoken"]["domain"])
        token = session.json()["csrfToken"]
        credentials = {"email": self.admin.email, "password": "Large-Orange-Example-87"}
        payload = {"data": json.dumps(credentials), "content_type": "application/json"}
        wrong_origin = browser.post(
            "/api/admin/login/", **payload,
            headers={"origin": "https://other.bitecraft.test", "x-csrftoken": token},
        )
        self.assertEqual(wrong_origin.status_code, 403)
        no_token = browser.post("/api/admin/login/", **payload, headers={"origin": origin})
        self.assertEqual(no_token.status_code, 403)
        signed_in = browser.post(
            "/api/admin/login/", **payload, headers={"origin": origin, "x-csrftoken": token},
        )
        self.assertEqual(signed_in.status_code, 200)
        self.assertTrue(signed_in.json()["user"]["isAdmin"])
        session_cookie = signed_in.cookies["sessionid"]
        self.assertTrue(session_cookie["secure"])
        self.assertTrue(session_cookie["httponly"])
        self.assertEqual(session_cookie["samesite"], "Lax")
        self.assertFalse(session_cookie["domain"])
        self.assertEqual(browser.get("/api/admin/strategy/").status_code, 200)
        self.assertEqual(browser.get("/django-admin/").status_code, 200)
        insecure = Client(headers={"host": host}).get("/api/session/")
        self.assertEqual(insecure.status_code, 301)
        self.assertEqual(insecure["Location"], f"https://{host}/api/session/")

    def test_customer_registration_profile_password_and_logout(self):
        response = self.write("/api/auth/register/", {
            "name": "Shopper", "email": "Shopper@example.test", "phone": "09876 543210",
            "password": "Golden-Wafer-Tiger-45",
            "isAdmin": True,
        })
        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.json()["user"]["isAdmin"])
        self.assertEqual(response.json()["user"]["email"], "shopper@example.test")
        self.assertEqual(response.json()["user"]["phone"], "+919876543210")
        self.assertEqual(self.browser.get("/api/admin/listings/").status_code, 403)
        updated = self.write("/api/profile/", {"name": "New display name"})
        self.assertEqual(updated.json()["user"]["name"], "New display name")
        wrong = self.write("/api/profile/password/", {"current_password": "wrong", "password": "Another-Tiger-Price-80"})
        self.assertEqual(wrong.status_code, 400)
        changed = self.write("/api/profile/password/", {
            "current_password": "Golden-Wafer-Tiger-45", "password": "Another-Tiger-Price-80",
        })
        self.assertEqual(changed.status_code, 200)
        self.assertEqual(self.browser.get("/api/session/").json()["user"]["name"], "New display name")
        self.assertIsNone(self.write("/api/auth/logout/").json()["user"])
        rejected = self.write("/api/auth/login/", {"email": "shopper@example.test", "password": "Golden-Wafer-Tiger-45"})
        self.assertEqual(rejected.status_code, 401)
        accepted = self.write("/api/auth/login/", {"email": "shopper@example.test", "password": "Another-Tiger-Price-80"})
        self.assertEqual(accepted.status_code, 200)
        self.write("/api/auth/logout/")
        accepted = self.write("/api/auth/login/", {"identifier": "+91 (98765) 43210", "password": "Another-Tiger-Price-80"})
        self.assertEqual(accepted.status_code, 200)
        self.assertEqual(accepted.json()["user"]["email"], "shopper@example.test")

    def test_admin_listing_access_publication_and_review_visibility(self):
        self.assertEqual(self.browser.get("/api/admin/listings/").status_code, 401)
        self.assertEqual(self.write("/api/admin/listings/", self.listing).status_code, 401)
        credentials = {"email": self.admin.email, "password": "Large-Orange-Example-87"}
        self.assertEqual(self.write("/api/auth/login/", credentials).status_code, 401)
        signed_in = self.write("/api/admin/login/", credentials)
        self.assertTrue(signed_in.json()["user"]["isAdmin"])
        self.assertEqual(self.browser.post("/api/admin/listings/", self.listing).status_code, 403)

        created = self.write("/api/admin/listings/", self.listing)
        self.assertEqual(created.status_code, 201)
        self.assertTrue(Listing.objects.filter(slug="mango-preview").exists())
        self.assertEqual(self.browser.get("/api/catalogue/").json()["listings"], [])

        updated = self.write("/api/admin/listings/mango-preview/", {**self.listing, "published": True}, "put")
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(self.browser.get("/api/catalogue/").json()["listings"][0]["price"], 75)

        self.write("/api/admin/listings/mango-cream/", {**self.listing, "published": False}, "put")
        Review.objects.create(display_name="Example reviewer", product="Mango Cream", quote="Pending")
        Review.objects.create(display_name="Approved reviewer", product="Mango Cream", quote="Approved", approved=True)
        catalogue = self.browser.get("/api/catalogue/").json()
        self.assertEqual(catalogue["hiddenSlugs"], ["mango-cream"])
        self.assertEqual([review["quote"] for review in catalogue["reviews"]], ["Approved"])

    def test_phone_validation_and_existing_account(self):
        secret = "Western-Wafer-Example-16"
        legacy = self.users.objects.create_user(email="legacy@example.test", password=secret)
        signup = {"name": "New shopper", "email": "new@example.test", "password": secret}
        self.assertEqual(self.write("/api/auth/register/", signup).status_code, 400)
        self.assertEqual(self.write("/api/auth/register/", {**signup, "phone": "+91 123"}).status_code, 400)
        self.assertEqual(self.write("/api/auth/register/", {**signup, "phone": "+1 (202) 555-0124"}).status_code, 200)
        self.write("/api/auth/logout/")
        duplicate = self.write("/api/auth/register/", {**signup, "email": "other@example.test", "phone": "+12025550124"})
        self.assertEqual(duplicate.status_code, 409)

        signed_in = self.write("/api/auth/login/", {"identifier": legacy.email, "password": secret})
        self.assertEqual(signed_in.status_code, 200)
        self.assertIsNone(signed_in.json()["user"]["phone"])
        self.assertEqual(self.write("/api/profile/", {"name": "Legacy shopper", "phone": "+12025550124"}).status_code, 409)
        saved = self.write("/api/profile/", {"name": "Legacy shopper", "phone": "9876543210"})
        self.assertEqual(saved.json()["user"]["phone"], "+919876543210")
        self.write("/api/auth/logout/")
        success = self.write("/api/auth/login/", {"identifier": "9876543210", "password": secret})
        self.assertEqual(success.json()["user"]["email"], legacy.email)

    def test_legacy_oauth_routes_are_removed(self):
        self.assertEqual(self.write("/api/auth/google/start/").status_code, 404)
        self.assertEqual(self.browser.get("/api/auth/google/callback/").status_code, 404)

    @override_settings(WHATSAPP_BUSINESS_NUMBER="+91 9876543210")
    def test_whatsapp_number_is_normalized_for_config(self):
        self.assertEqual(self.browser.get("/api/session/").json()["whatsappNumber"], "919876543210")

