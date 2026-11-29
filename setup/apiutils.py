import json
import logging
from functools import wraps

from django.db import DatabaseError, connection
from django.db.models import Q
from django.http import JsonResponse

log = logging.getLogger(__name__)


def api(view):
    @wraps(view)
    def wrapper(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return JsonResponse({"erro": "Faça login para continuar."}, status=401)
        try:
            return view(request, *args, **kwargs)
        except ValueError as erro:
            return JsonResponse({"erro": str(erro)}, status=400)
        except DatabaseError as erro:
            if erro.args and erro.args[0] == 1644 and len(erro.args) > 1:
                return JsonResponse({"erro": erro.args[1]}, status=400)
            log.exception("Erro de banco de dados")
            return JsonResponse({"erro": "Erro no banco de dados."}, status=500)

    return wrapper


def corpo(request):
    try:
        return json.loads(request.body or "{}")
    except json.JSONDecodeError:
        raise ValueError("JSON inválido.")


def chamar(procedure, *parametros):
    with connection.cursor() as cursor:
        cursor.callproc(procedure, parametros)


def inteiro(valor, nome, minimo=None):
    try:
        numero = int(valor)
    except (TypeError, ValueError):
        raise ValueError(f"Valor inválido em {nome}.")
    if minimo is not None and numero < minimo:
        raise ValueError(f"{nome} deve ser pelo menos {minimo}.")
    return numero


def proximo_codigo(modelo, prefixo):
    maior = 0
    for codigo in modelo.objects.values_list("codigo", flat=True):
        digitos = "".join(c for c in codigo if c.isdigit())
        if digitos:
            maior = max(maior, int(digitos))
    return f"{prefixo}{maior + 1:04d}"


def localizar(queryset, termo, exatos, parciais):
    termo = termo.strip()
    filtro_exato = Q()
    for campo in exatos:
        filtro_exato |= Q(**{f"{campo}__iexact": termo})
    exato = queryset.filter(filtro_exato)[:1]
    if exato:
        return list(exato)
    filtro_parcial = Q()
    for campo in parciais:
        filtro_parcial |= Q(**{f"{campo}__icontains": termo})
    return list(queryset.filter(filtro_parcial)[:20])
