from django.contrib.auth.decorators import login_required
from django.shortcuts import render
from django.views.decorators.csrf import ensure_csrf_cookie


@login_required(login_url='login_usuarios')
@ensure_csrf_cookie
def index(request):
    return render(request, 'dashboard/index.html')
