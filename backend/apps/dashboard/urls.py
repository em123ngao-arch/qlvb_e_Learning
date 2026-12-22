from django.urls import path
from . import views

app_name = "dashboard"

urlpatterns = [
    path("overview/", views.dashboard_overview_view, name="overview"),
]
