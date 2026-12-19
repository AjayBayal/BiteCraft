from django.urls import path

from . import views

urlpatterns = [
    path("", views.bootstrap),
    path("analysis/", views.analysis),
    path("survey/", views.survey),
    path("survey/<int:pk>/", views.survey_response),
    path("records/<slug:key>/", views.record),
    path("scenarios/", views.scenarios),
    path("import/<slug:kind>/", views.upload),
    path("template/<slug:kind>/<slug:encoding>/", views.download_template),
    path("export/<slug:encoding>/", views.export),
]

