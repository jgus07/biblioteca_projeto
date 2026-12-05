import os

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.urls import reverse
from django.utils.encoding import force_bytes
from django.utils.html import escape
from django.utils.http import urlsafe_base64_encode


def email_configurado():
    mailers = getattr(settings, "MAILERS", None) or {}
    backend = mailers.get("default", {}).get(
        "BACKEND", "django.core.mail.backends.smtp.EmailBackend"
    )
    return "smtp" in backend


def enviar_confirmacao(request, conta):
    uid = urlsafe_base64_encode(force_bytes(conta.pk))
    token = default_token_generator.make_token(conta)
    caminho = reverse("confirmar_email", args=[uid, token])
    site = os.getenv("SITE_URL", "").strip().rstrip("/")
    link = site + caminho if site else request.build_absolute_uri(caminho)
    nome = conta.first_name or "tudo bem"

    texto = (
        f"Olá, {nome}!\n\n"
        "Recebemos um pedido de cadastro na Biblioteca Escolar com este e-mail.\n"
        "Para ativar sua conta, abra o link abaixo:\n\n"
        f"{link}\n\n"
        "O link vale por alguns dias. Se você não fez este cadastro, ignore esta mensagem."
    )

    html = (
        f"<p>Olá, {escape(nome)}!</p>"
        "<p>Recebemos um pedido de cadastro na <strong>Biblioteca Escolar</strong> "
        "com este e-mail.</p>"
        f'<p><a href="{escape(link)}" style="display:inline-block;padding:10px 18px;'
        'background:#0d6efd;color:#ffffff;text-decoration:none;border-radius:6px;">'
        "Confirmar meu e-mail</a></p>"
        f"<p>Se o botão não funcionar, copie este endereço no navegador:<br>{escape(link)}</p>"
        "<p>O link vale por alguns dias. Se você não fez este cadastro, ignore esta mensagem.</p>"
    )

    send_mail(
        "Confirme seu e-mail - Biblioteca Escolar",
        texto,
        settings.DEFAULT_FROM_EMAIL,
        [conta.email],
        html_message=html,
    )