from django.db.models import Sum
from django.http import JsonResponse

from livros.models import Livro
from setup.apiutils import api


@api
def dashboard(request):
    soma = Livro.objects.aggregate(total=Sum("quantidade"), disp=Sum("quantidade_disponivel"))
    total = soma["total"] or 0
    disponiveis = soma["disp"] or 0
    return JsonResponse({
        "total_livros": total,
        "disponiveis": disponiveis,
        "emprestados": total - disponiveis,
    })
