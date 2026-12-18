import json
import re
from pathlib import Path

from django.conf import settings
from django.contrib.auth import authenticate, login, logout, update_session_auth_hash
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET, require_POST, require_http_methods

from .models import Listing, Review, User

PRODUCT_IMAGES = Path(__file__).resolve().parents[2] / "public" / "assets" / "products"
SLUG = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


def failure(message, status=400):
    return JsonResponse({"error": message}, status=status)


def payload(request):
    try:
        data = json.loads(request.body)
    except (ValueError, UnicodeDecodeError):
        raise ValidationError("Provide a valid JSON object.")
    if not isinstance(data, dict):
        raise ValidationError("Provide a valid JSON object.")
    return data


def value(data, key, limit, trim=True):
    text = data.get(key, "")
    if not isinstance(text, str) or len(text) > limit:
        raise ValidationError(f"Enter a valid {key.replace('_', ' ')}.")
    return text.strip() if trim else text


def user_data(user):
    if not user.is_authenticated:
        return None
    return {
        "id": user.pk, "email": user.email, "name": user.first_name, "isAdmin": user.is_staff,
        "phone": user.phone, "hasPassword": user.has_usable_password(),
    }


def session_data(request):
    number = re.sub(r"[ +().-]", "", settings.WHATSAPP_BUSINESS_NUMBER)
    return JsonResponse({
        "user": user_data(request.user), "csrfToken": get_token(request),
        "whatsappNumber": number if re.fullmatch(r"[1-9][0-9]{6,14}", number) else "",
    })


@never_cache
@require_GET
def session(request):
    return session_data(request)


def normalize_phone(phone):
    digits = re.sub(r"[\s().-]", "", phone)
    if re.fullmatch(r"(?:0|91)?[1-9][0-9]{9}", digits):
        return "+91" + digits[-10:]
    if digits.startswith("+91"):
        return digits if re.fullmatch(r"\+91[1-9][0-9]{9}", digits) else None
    return digits if re.fullmatch(r"\+[1-9][0-9]{7,14}", digits) else None


@never_cache
@require_POST
def register(request):
    try:
        data = payload(request)
        email = value(data, "email", 254).lower()
        name = value(data, "name", 100)
        phone = normalize_phone(value(data, "phone", 40))
        secret = value(data, "password", 128, trim=False)
        validate_email(email)
        if not name:
            raise ValidationError("Enter your name.")
        if not phone:
            raise ValidationError("Enter a valid phone number with its country code, or a 10-digit Indian number.")
        validate_password(secret, User(email=email, first_name=name))
        with transaction.atomic():
            user = User.objects.create_user(email=email, password=secret, first_name=name, phone=phone)
    except ValidationError as error:
        return failure(" ".join(error.messages))
    except IntegrityError:
        return failure("An account already uses this email or phone number. Sign in to that account.", 409)
    login(request, user)
    return session_data(request)


@never_cache
@require_POST
def sign_in(request):
    return authenticate_account(request, staff=False)


@never_cache
@require_POST
def admin_sign_in(request):
    return authenticate_account(request, staff=True)


def authenticate_account(request, *, staff):
    try:
        data = payload(request)
        field = "identifier" if not staff and "identifier" in data else "email"
        identifier = value(data, field, 254).lower()
        secret = value(data, "password", 128, trim=False)
    except ValidationError as error:
        return failure(" ".join(error.messages))
    email = identifier
    if not staff and "@" not in identifier:
        phone = normalize_phone(identifier)
        email = ""
        if phone:
            email = User.objects.filter(phone=phone, is_staff=False).values_list("email", flat=True).first() or ""
    user = authenticate(request, username=email, password=secret)
    if user is None or user.is_staff != staff:
        message = "Your email or password is incorrect." if staff else "Your email, phone number or password is incorrect."
        return failure(message, 401)
    login(request, user)
    return session_data(request)


@never_cache
@require_POST
def sign_out(request):
    logout(request)
    return session_data(request)


@never_cache
@require_POST
def profile(request):
    if not request.user.is_authenticated:
        return failure("Sign in to edit your profile.", 401)
    try:
        data = payload(request)
        name = value(data, "name", 100)
        if not name:
            raise ValidationError("Enter your name.")
        update_fields = ["first_name"]
        if "phone" in data:
            entered_phone = value(data, "phone", 40)
            phone = normalize_phone(entered_phone)
            if entered_phone and not phone:
                raise ValidationError("Enter a valid phone number with its country code, or a 10-digit Indian number.")
            request.user.phone = phone
            update_fields.append("phone")
    except ValidationError as error:
        return failure(" ".join(error.messages))
    request.user.first_name = name
    try:
        with transaction.atomic():
            request.user.save(update_fields=update_fields)
    except IntegrityError:
        return failure("That phone number is already used by another account.", 409)
    return session_data(request)


@never_cache
@require_POST
def password(request):
    if not request.user.is_authenticated:
        return failure("Sign in to change your password.", 401)
    try:
        data = payload(request)
        current = value(data, "current_password", 128, trim=False)
        updated = value(data, "password", 128, trim=False)
        if request.user.has_usable_password() and not request.user.check_password(current):
            raise ValidationError("Your current password is incorrect.")
        validate_password(updated, request.user)
    except ValidationError as error:
        return failure(" ".join(error.messages))
    request.user.set_password(updated)
    request.user.save(update_fields=["password"])
    update_session_auth_hash(request, request.user)
    return session_data(request)


def listing_data(listing):
    return {
        "slug": listing.slug, "template": listing.template, "name": listing.name,
        "description": listing.description, "price": listing.price, "published": listing.published,
    }


@require_GET
def catalogue(request):
    listings = list(Listing.objects.all())
    return JsonResponse({
        "listings": [listing_data(item) for item in listings if item.published],
        "hiddenSlugs": [item.slug for item in listings if not item.published and item.slug == item.template],
        "reviews": list(Review.objects.filter(approved=True).values("display_name", "product", "quote")[:12]),
    })


def staff_required(request):
    if not request.user.is_authenticated:
        return failure("Sign in to open the dashboard.", 401)
    if not request.user.is_staff:
        return failure("This dashboard is for administrators.", 403)
    return None


def save_listing(data, slug=None):
    slug = slug or value(data, "slug", 80)
    template = value(data, "template", 80)
    if not SLUG.fullmatch(slug) or not SLUG.fullmatch(template):
        raise ValidationError("Use lowercase letters, numbers and hyphens in product URLs.")
    if not (PRODUCT_IMAGES / template / "front.webp").is_file():
        raise ValidationError("Choose an existing product template.")
    if (PRODUCT_IMAGES / slug / "front.webp").is_file() and slug != template:
        raise ValidationError("This URL already belongs to another BiteCraft product.")
    name = value(data, "name", 100)
    description = value(data, "description", 600)
    if not name or not description:
        raise ValidationError("Enter the name and description.")
    price = data.get("price")
    published = data.get("published")
    if type(price) is not int or not 1 <= price <= 99999 or type(published) is not bool:
        raise ValidationError("Enter a whole rupee price and a publishing status.")
    return {"slug": slug, "template": template, "name": name, "description": description, "price": price, "published": published}


@never_cache
@require_http_methods(["GET", "POST"])
def admin_listings(request):
    denied = staff_required(request)
    if denied:
        return denied
    if request.method == "GET":
        return JsonResponse({"listings": [listing_data(item) for item in Listing.objects.all()]})
    try:
        listing = Listing.objects.create(**save_listing(payload(request)))
    except ValidationError as error:
        return failure(" ".join(error.messages))
    except IntegrityError:
        return failure("This product URL already exists.", 409)
    return JsonResponse({"listing": listing_data(listing)}, status=201)


@never_cache
@require_http_methods(["PUT", "DELETE"])
def admin_listing(request, slug):
    denied = staff_required(request)
    if denied:
        return denied
    if request.method == "DELETE":
        Listing.objects.filter(slug=slug).delete()
        return JsonResponse({"ok": True})
    try:
        fields = save_listing(payload(request), slug=slug)
    except ValidationError as error:
        return failure(" ".join(error.messages))
    fields.pop("slug")
    listing, _ = Listing.objects.update_or_create(slug=slug, defaults=fields)
    return JsonResponse({"listing": listing_data(listing)})

