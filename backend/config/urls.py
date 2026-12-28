"""URL configuration for ITC E-Learning project."""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("accounts.urls", namespace="accounts")),
    path("api/accounts/", include("accounts.employee_urls", namespace="employee_management")),
    path("api/positions/", include("accounts.position_urls", namespace="positions")),
    path("api/organizations/", include("organizations.urls", namespace="organizations")),
    path("api/", include("authorization.urls", namespace="authorization")),
    path("api/courses/", include("courses.urls", namespace="courses")),
    path("api/dashboard/", include("dashboard.urls", namespace="dashboard")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
