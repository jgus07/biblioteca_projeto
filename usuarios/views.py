from django.shortcuts import redirect, render
from django.views.decorators.csrf import ensure_csrf_cookie


@ensure_csrf_cookie
def login(request):
    if request.user.is_authenticated:
        return redirect('index_dashboard')
    return render(request, 'usuarios/login.html')
