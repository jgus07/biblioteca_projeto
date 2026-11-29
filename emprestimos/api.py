from datetime import timedelta

from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.http import require_http_methods

from setup.apiutils import api, chamar, corpo, inteiro

from .models import Emprestimo, Reserva

PRAZO_DIAS = 7
ST_RETIRADA = "Disponível para retirada"


def emprestimo_json(e):
    hoje = timezone.localdate()
    return {
        "id": e.id,
        "codigo_usuario": e.usuario.codigo,
        "nome_usuario": e.usuario.nome,
        "livro_id": e.livro_id,
        "codigo_exemplar": e.livro.codigo,
        "titulo": e.livro.titulo,
        "quantidade": e.quantidade,
        "data_emprestimo": e.data_emprestimo.isoformat(),
        "data_prevista": e.data_prevista.isoformat(),
        "renovacoes": e.renovacoes,
        "dias_atraso": (hoje - e.data_prevista).days,
    }


def reserva_json(r):
    return {
        "id": r.id,
        "codigo_usuario": r.usuario.codigo,
        "nome_usuario": r.usuario.nome,
        "livro_id": r.livro_id,
        "codigo_exemplar": r.livro.codigo,
        "titulo": r.livro.titulo,
        "data_reserva": r.data_reserva.isoformat(),
        "status": r.status,
    }


def buscar_emprestimo(emprestimo_id):
    emprestimo = Emprestimo.objects.filter(pk=emprestimo_id).first()
    if emprestimo is None:
        raise ValueError("Empréstimo não encontrado.")
    return emprestimo


@api
@require_http_methods(["GET", "POST"])
def emprestimos(request):
    if request.method == "GET":
        base = Emprestimo.objects.filter(status="Emprestado").select_related("usuario", "livro")
        return JsonResponse({
            "emprestimos": [emprestimo_json(e) for e in base.order_by("data_prevista")]
        })

    dados = corpo(request)
    usuario_id = inteiro(dados.get("usuario_id"), "usuario_id", 1)
    itens = dados.get("itens") or []
    if not itens:
        raise ValueError("Adicione pelo menos uma obra.")
    for item in itens:
        chamar(
            "sp_emprestar",
            usuario_id,
            inteiro(item.get("livro_id"), "livro_id", 1),
            inteiro(item.get("quantidade", 1), "quantidade", 1),
        )
    prevista = timezone.localdate() + timedelta(days=PRAZO_DIAS)
    return JsonResponse({"ok": True, "data_prevista": prevista.isoformat()}, status=201)


@api
@require_http_methods(["POST"])
def devolver(request, emprestimo_id):
    emprestimo = buscar_emprestimo(emprestimo_id)
    atraso = (timezone.localdate() - emprestimo.data_prevista).days
    antes = set(
        Reserva.objects.filter(livro_id=emprestimo.livro_id, status=ST_RETIRADA)
        .values_list("id", flat=True)
    )
    chamar("sp_devolver", emprestimo_id)
    novas = (
        Reserva.objects.filter(livro_id=emprestimo.livro_id, status=ST_RETIRADA)
        .exclude(id__in=antes)
        .select_related("usuario")
    )
    return JsonResponse({
        "ok": True,
        "dias_atraso": max(atraso, 0),
        "reservas_liberadas": [r.usuario.nome for r in novas],
    })


@api
@require_http_methods(["POST"])
def renovar(request, emprestimo_id):
    buscar_emprestimo(emprestimo_id)
    chamar("sp_renovar", emprestimo_id)
    emprestimo = buscar_emprestimo(emprestimo_id)
    return JsonResponse({"ok": True, "data_prevista": emprestimo.data_prevista.isoformat()})


@api
@require_http_methods(["GET", "POST"])
def reservas(request):
    if request.method == "GET":
        itens = (
            Reserva.objects.filter(status__in=["Aguardando", ST_RETIRADA])
            .select_related("usuario", "livro")
            .order_by("id")
        )
        return JsonResponse({"reservas": [reserva_json(r) for r in itens]})

    dados = corpo(request)
    chamar(
        "sp_reservar",
        inteiro(dados.get("usuario_id"), "usuario_id", 1),
        inteiro(dados.get("livro_id"), "livro_id", 1),
    )
    return JsonResponse({"ok": True}, status=201)


@api
@require_http_methods(["POST"])
def cancelar_reserva(request, reserva_id):
    chamar("sp_cancelar_reserva", reserva_id)
    return JsonResponse({"ok": True})
