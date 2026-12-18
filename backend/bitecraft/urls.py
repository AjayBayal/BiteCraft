from django.contrib import admin
from django.urls import path

from storefront import views

urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("api/session/", views.session),
    path("api/auth/register/", views.register),
    path("api/auth/login/", views.sign_in),
    path("api/auth/logout/", views.sign_out),
    path("api/profile/", views.profile),
    path("api/profile/password/", views.password),
    path("api/catalogue/", views.catalogue),
    path("api/admin/login/", views.admin_sign_in),
    path("api/admin/listings/", views.admin_listings),
    path("api/admin/listings/<slug:slug>/", views.admin_listing),
]

