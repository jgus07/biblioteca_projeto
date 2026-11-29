from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('setup.api_urls')),
    path('', include('usuarios.urls')),
    path('dashboard/', include('dashboard.urls')),
    path('livros/', include('livros.urls')),
    path('emprestimos/', include('emprestimos.urls')),
]
