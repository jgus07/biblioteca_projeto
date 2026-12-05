from django.urls import path

from dashboard import api as api_dashboard
from emprestimos import api as api_emprestimos
from livros import api as api_livros
from usuarios import api as api_usuarios

urlpatterns = [
    path("login/", api_usuarios.login_api),
    path("logout/", api_usuarios.logout_api),
    path("cadastro/", api_usuarios.cadastro_api),
    path("reenviar-confirmacao/", api_usuarios.reenviar_confirmacao_api),
    path("eu/", api_usuarios.eu),
    path("usuarios/", api_usuarios.usuarios),

    path("dashboard/", api_dashboard.dashboard),

    path("livros/", api_livros.livros),

    path("emprestimos/", api_emprestimos.emprestimos),
    path("emprestimos/<int:emprestimo_id>/devolver/", api_emprestimos.devolver),
    path("emprestimos/<int:emprestimo_id>/renovar/", api_emprestimos.renovar),
    path("reservas/", api_emprestimos.reservas),
    path("reservas/<int:reserva_id>/cancelar/", api_emprestimos.cancelar_reserva),
]
