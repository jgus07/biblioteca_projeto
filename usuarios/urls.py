from django.urls import path
from . import views 

urlpatterns = [
    path('', views.login, name='login_usuarios'),
    path('confirmar/<uidb64>/<token>/', views.confirmar_email, name='confirmar_email'),
]
