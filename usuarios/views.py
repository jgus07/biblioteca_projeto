from django.contrib.auth.models import User
from django.contrib.auth.tokens import default_token_generator
from django.shortcuts import redirect, render
from django.urls import reverse
from django.utils.http import urlsafe_base64_decode
from django.views.decorators.csrf import ensure_csrf_cookie


@ensure_csrf_cookie
def login(request):
    if request.user.is_authenticated:
        return redirect('index_dashboard')
    return render(request, 'usuarios/login.html')


def confirmar_email(request, uidb64, token):
    try:
        pk = urlsafe_base64_decode(uidb64).decode()
        conta = User.objects.get(pk=pk)
    except (TypeError, ValueError, OverflowError, User.DoesNotExist):
        conta = None

    destino = reverse('login_usuarios')

    if conta is not None and default_token_generator.check_token(conta, token):
        if not conta.is_active and conta.last_login is None:
            conta.is_active = True
            conta.save(update_fields=["is_active"])
        return redirect(destino + "?confirmado=1")

    return redirect(destino + "?confirmado=0")
