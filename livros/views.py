from django.contrib.auth.decorators import login_required
from django.shortcuts import render
from django.views.decorators.csrf import ensure_csrf_cookie


@login_required(login_url='login_usuarios')
@ensure_csrf_cookie
def add(request):
    return render(request, 'livros/add.html')


@login_required(login_url='login_usuarios')
@ensure_csrf_cookie
def consultar(request):
    return render(request, 'livros/consultar.html')
