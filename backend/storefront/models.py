from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class UserManager(BaseUserManager):
    use_in_migrations = True

    def _create_user(self, email, password, **fields):
        if not email:
            raise ValueError("An email is required.")
        user = self.model(email=email.strip().lower(), **fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email, password=None, **fields):
        fields.setdefault("is_staff", False)
        fields.setdefault("is_superuser", False)
        return self._create_user(email, password, **fields)

    def create_superuser(self, email, password=None, **fields):
        fields.setdefault("is_staff", True)
        fields.setdefault("is_superuser", True)
        if fields["is_staff"] is not True or fields["is_superuser"] is not True:
            raise ValueError("A superuser requires staff and superuser permissions.")
        return self._create_user(email, password, **fields)


class User(AbstractUser):
    username = None
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=16, unique=True, null=True, blank=True)
    # Retain existing provider identifiers without using them for authentication.
    google_subject = models.CharField(max_length=255, unique=True, null=True, blank=True, editable=False)
    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []
    objects = UserManager()


class Listing(models.Model):
    slug = models.SlugField(max_length=80, primary_key=True)
    template = models.SlugField(max_length=80)
    name = models.CharField(max_length=100)
    description = models.TextField(max_length=600)
    price = models.PositiveIntegerField(validators=[MinValueValidator(1), MaxValueValidator(99999)])
    published = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["slug"]

    def __str__(self):
        return self.name


class Review(models.Model):
    display_name = models.CharField(max_length=70)
    product = models.CharField(max_length=100)
    quote = models.CharField(max_length=400)
    approved = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.display_name + " · " + self.product

