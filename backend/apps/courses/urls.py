from django.urls import path

from . import views

app_name = "courses"

urlpatterns = [
    path("categories/", views.category_list_create_view, name="category-list-create"),
    path("categories/<int:pk>/", views.category_detail_view, name="category-detail"),
    path("options/", views.course_options_view, name="course-options"),
    path("", views.course_list_create_view, name="course-list-create"),
    path("<int:pk>/", views.course_detail_view, name="course-detail"),
]
