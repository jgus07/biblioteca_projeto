import smtplib

from django.conf import settings
from django.core.mail import send_mail
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Envia um e-mail de teste e mostra o motivo exato se falhar."

    def add_arguments(self, parser):
        parser.add_argument("destino", help="E-mail que vai receber o teste")

    def handle(self, *args, destino, **opcoes):
        mailers = getattr(settings, "MAILERS", {}) or {}
        config = mailers.get("default", {})
        backend = config.get("BACKEND", "django.core.mail.backends.smtp.EmailBackend")
        opcoes_smtp = config.get("OPTIONS", {})

        self.stdout.write(f"Backend: {backend}")
        if "smtp" in backend:
            self.stdout.write(
                f"Servidor: {opcoes_smtp.get('host')}  porta: {opcoes_smtp.get('port', 'padrão')}  "
                f"usuário: {opcoes_smtp.get('username')}"
            )
            self.stdout.write(f"Remetente: {settings.DEFAULT_FROM_EMAIL}")
        else:
            self.stdout.write(self.style.WARNING(
                "O envio real NÃO está configurado: a mensagem será apenas impressa aqui no "
                "terminal e ninguém vai recebê-la. Veja a seção de e-mail no README "
                "e preencha as variáveis EMAIL_* no arquivo .env."
            ))

        try:
            send_mail(
                "Teste - Biblioteca Escolar",
                "Se você recebeu esta mensagem, o envio de e-mails está funcionando.",
                settings.DEFAULT_FROM_EMAIL,
                [destino],
            )
        except smtplib.SMTPAuthenticationError as erro:
            self.stdout.write(self.style.ERROR(f"O servidor recusou o usuário/senha: {erro}"))
            self.stdout.write(
                "No Gmail, a senha comum não funciona. É preciso ativar a verificação em duas "
                "etapas e criar uma 'senha de app' (16 letras, sem espaços) em "
                "myaccount.google.com/apppasswords."
            )
        except (smtplib.SMTPConnectError, ConnectionError, TimeoutError, OSError) as erro:
            self.stdout.write(self.style.ERROR(f"Não consegui conectar ao servidor: {erro}"))
            self.stdout.write(
                "Confira o EMAIL_HOST e a EMAIL_PORT, a internet e se o antivírus/firewall "
                "ou a rede da escola bloqueia a porta 587."
            )
        except Exception as erro:
            self.stdout.write(self.style.ERROR(f"{type(erro).__name__}: {erro}"))
        else:
            if "smtp" in backend:
                self.stdout.write(self.style.SUCCESS(
                    f"Enviado para {destino}. Veja a caixa de entrada e também o spam."
                ))
            else:
                self.stdout.write(self.style.WARNING(
                    "Mensagem impressa acima (modo de teste), nada foi enviado."
                ))
