from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.db.models import Sum
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_http_methods

from emprestimos.models import Emprestimo
from setup.apiutils import api, corpo, inteiro, localizar, proximo_codigo

from .models import Usuario


def usuario_json(usuario):
    hoje = timezone.localdate()
    abertos = Emprestimo.objects.filter(usuario=usuario, status="Emprestado")
    return {
        "id": usuario.id,
        "codigo": usuario.codigo,
        "nome": usuario.nome,
        "cpf": usuario.cpf or "",
        "sexo": usuario.sexo or "",
        "grau": usuario.grau or "",
        "turno": usuario.turno or "",
        "curso": usuario.curso or "",
        "limite": usuario.limite_emprestimos,
        "status": usuario.status,
        "em_uso": abertos.aggregate(t=Sum("quantidade"))["t"] or 0,
        "atrasos": abertos.filter(data_prevista__lt=hoje).count(),
    }


@require_http_methods(["POST"])
def login_api(request):
    dados = corpo(request)
    email = (dados.get("email") or "").strip().lower()
    conta = authenticate(request, username=email, password=dados.get("senha") or "")
    if conta is None:
        return JsonResponse({"erro": "E-mail ou senha incorretos."}, status=400)
    login(request, conta)
    return JsonResponse({"nome": conta.first_name or conta.username})


@require_http_methods(["POST"])
def logout_api(request):
    logout(request)
    return JsonResponse({"ok": True})


@require_http_methods(["POST"])
def cadastro_api(request):
    dados = corpo(request)
    nome = (dados.get("nome") or "").strip()
    email = (dados.get("email") or "").strip().lower()
    senha = dados.get("senha") or ""
    if not nome or not email or not senha:
        return JsonResponse({"erro": "Preencha todos os campos."}, status=400)
    if len(senha) < 6:
        return JsonResponse({"erro": "A senha precisa ter pelo menos 6 caracteres."}, status=400)
    if User.objects.filter(username=email).exists():
        return JsonResponse({"erro": "Este e-mail já está cadastrado."}, status=400)
    User.objects.create_user(username=email, email=email, password=senha, first_name=nome)
    return JsonResponse({"ok": True}, status=201)


@ensure_csrf_cookie
def eu(request):
    if not request.user.is_authenticated:
        return JsonResponse({"erro": "Faça login para continuar."}, status=401)
    return JsonResponse({"nome": request.user.first_name or request.user.username})


@api
@require_http_methods(["GET", "POST"])
def usuarios(request):
    if request.method == "GET":
        termo = request.GET.get("q", "").strip()
        if not termo:
            raise ValueError("Informe um termo de busca.")
        itens = localizar(Usuario.objects.all(), termo, ["codigo", "cpf"], ["nome"])
        return JsonResponse({"usuarios": [usuario_json(u) for u in itens]})

    dados = corpo(request)
    nome = (dados.get("nome") or "").strip()
    if not nome:
        raise ValueError("Informe o nome do usuário.")
    cpf = (dados.get("cpf") or "").strip() or None
    if cpf and Usuario.objects.filter(cpf=cpf).exists():
        raise ValueError("Já existe um usuário com este CPF/RG.")
    usuario = Usuario.objects.create(
        codigo=proximo_codigo(Usuario, "U"),
        nome=nome,
        cpf=cpf,
        sexo=(dados.get("sexo") or "").strip() or None,
        grau=(dados.get("grau") or "").strip() or None,
        turno=(dados.get("turno") or "").strip() or None,
        curso=(dados.get("curso") or "").strip() or None,
        limite_emprestimos=inteiro(dados.get("limite", 3), "limite", 1),
        status="Ativo",
    )
    return JsonResponse(usuario_json(usuario), status=201)
