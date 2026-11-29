from django.http import JsonResponse
from django.views.decorators.http import require_http_methods

from setup.apiutils import api, corpo, inteiro, localizar, proximo_codigo

from .models import Categoria, Livro


def livro_json(livro):
    return {
        "id": livro.id,
        "codigo": livro.codigo,
        "titulo": livro.titulo,
        "autor": livro.autor,
        "ano": livro.ano,
        "editora": livro.editora,
        "isbn": livro.isbn or "",
        "categoria": livro.categoria.nome,
        "quantidade": livro.quantidade,
        "quantidade_disponivel": livro.quantidade_disponivel,
        "localizacao": livro.localizacao or "",
        "descricao": livro.descricao or "",
        "status": livro.status,
    }


@api
@require_http_methods(["GET", "POST"])
def livros(request):
    if request.method == "GET":
        termo = request.GET.get("q", "").strip()
        base = Livro.objects.select_related("categoria").order_by("-id")
        if termo:
            itens = localizar(base, termo, ["codigo", "isbn"], ["titulo", "autor", "codigo"])
        else:
            limite = inteiro(request.GET.get("limite", 200), "limite", 1)
            itens = list(base[:limite])
        return JsonResponse({"livros": [livro_json(l) for l in itens]})

    dados = corpo(request)
    for obrigatorio in ("titulo", "autor", "ano", "editora", "categoria"):
        if not str(dados.get(obrigatorio, "")).strip():
            raise ValueError(f"Informe o campo {obrigatorio}.")
    quantidade = inteiro(dados.get("quantidade", 1), "quantidade", 1)
    ano = inteiro(dados["ano"], "ano", 0)
    if ano > 2100:
        raise ValueError("Ano inválido.")
    try:
        categoria = Categoria.objects.get(nome=dados["categoria"])
    except Categoria.DoesNotExist:
        raise ValueError("Categoria inválida.")
    livro = Livro.objects.create(
        codigo=proximo_codigo(Livro, "L"),
        titulo=dados["titulo"].strip(),
        autor=dados["autor"].strip(),
        ano=ano,
        editora=dados["editora"].strip(),
        isbn=(dados.get("isbn") or "").strip() or None,
        categoria=categoria,
        quantidade=quantidade,
        quantidade_disponivel=quantidade,
        localizacao=(dados.get("localizacao") or "").strip() or None,
        descricao=(dados.get("descricao") or "").strip() or None,
    )
    return JsonResponse(livro_json(livro), status=201)
