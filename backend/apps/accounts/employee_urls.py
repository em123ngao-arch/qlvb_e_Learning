from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views_employee import EmployeeViewSet, GroupViewSet

app_name = "employee_management"

router = DefaultRouter()
router.register(r"employees", EmployeeViewSet, basename="employee")
router.register(r"groups", GroupViewSet, basename="group")

urlpatterns = [
    path("", include(router.urls)),
]
