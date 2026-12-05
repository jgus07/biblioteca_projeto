from django.conf import settings
from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from django.db import connection, transaction

TABELAS = ["categorias", "livros", "usuarios", "emprestimos", "reservas",
           "auth_user", "django_session"]
PROCEDURES = ["sp_emprestar", "sp_devolver", "sp_renovar", "sp_reservar",
              "sp_cancelar_reserva"]


class Command(BaseCommand):
    help = "Confere banco, procedures, e-mail e arquivos do projeto."

    def handle(self, *args, **opcoes):
        problemas = []

        def ok(texto):
            self.stdout.write(self.style.SUCCESS("[OK]    " + texto))

        def aviso(texto):
            self.stdout.write(self.style.WARNING("[AVISO] " + texto))

        def erro(texto):
            problemas.append(texto)
            self.stdout.write(self.style.ERROR("[ERRO]  " + texto))

        self.stdout.write("\n== BANCO DE DADOS ==")
        cfg = settings.DATABASES["default"]
        self.stdout.write(
            f"Motor: {cfg['ENGINE']} | banco: {cfg['NAME']} | "
            f"servidor: {cfg.get('HOST') or '-'} | usuário: {cfg.get('USER') or '-'}"
        )

        if "sqlite" in cfg["ENGINE"]:
            erro("O projeto está usando SQLite, não o MariaDB/MySQL. "
                 "Confira o bloco DATABASES do settings.py e o arquivo .env.")
            return self.fim(problemas)

        try:
            connection.ensure_connection()
            ok("Conexão com o banco funcionando")
        except Exception as e:
            erro(f"Não consegui conectar: {e}")
            texto = str(e)
            if "1045" in texto:
                self.stdout.write("   -> Usuário ou senha errados. Confira DB_USER e DB_PASSWORD no .env.")
            elif "1049" in texto:
                self.stdout.write("   -> O banco não existe. Crie o banco biblioteca_escolar.")
            elif "2002" in texto or "2003" in texto:
                self.stdout.write("   -> O servidor do banco não está rodando ou o DB_HOST/DB_PORT estão errados.")
            return self.fim(problemas)

        existentes = set(connection.introspection.table_names())
        for tabela in TABELAS:
            if tabela not in existentes:
                if tabela in ("auth_user", "django_session"):
                    erro(f"Tabela {tabela} não existe. Rode: python manage.py migrate")
                else:
                    erro(f"Tabela {tabela} não existe. Rode: python manage.py carregar_banco")
                continue
            with connection.cursor() as c:
                c.execute(f"SELECT COUNT(*) FROM {tabela}")
                total = c.fetchone()[0]
            ok(f"Tabela {tabela}: {total} registro(s)")

        with connection.cursor() as c:
            c.execute(
                "SELECT ROUTINE_NAME FROM information_schema.ROUTINES "
                "WHERE ROUTINE_SCHEMA = DATABASE() AND ROUTINE_TYPE = 'PROCEDURE'"
            )
            achadas = {linha[0] for linha in c.fetchall()}
        faltando = [p for p in PROCEDURES if p not in achadas]
        if faltando:
            erro("Procedures ausentes: " + ", ".join(faltando) +
                 ". Rode: python manage.py carregar_banco --recriar")
        else:
            ok("Procedures de empréstimo, devolução, renovação e reserva presentes")

        try:
            with transaction.atomic():
                with connection.cursor() as c:
                    c.execute("INSERT INTO categorias (nome) VALUES (%s)", ["__teste_escrita__"])
                transaction.set_rollback(True)
            ok("Escrita no banco funcionando (o teste foi desfeito)")
        except Exception as e:
            erro(f"Não consegui gravar no banco: {e}")

        self.stdout.write("\n== CONTAS DE LOGIN ==")
        if "auth_user" in existentes:
            total = User.objects.count()
            aguardando = User.objects.filter(is_active=False, last_login__isnull=True).count()
            ok(f"{total} conta(s), {aguardando} aguardando confirmação de e-mail")

        self.stdout.write("\n== E-MAIL ==")
        mailers = getattr(settings, "MAILERS", None) or {}
        config = mailers.get("default", {})
        backend = config.get("BACKEND", "django.core.mail.backends.smtp.EmailBackend")
        if not mailers:
            erro("MAILERS não está definido no settings.py.")
        elif "smtp" in backend:
            opcoes_smtp = config.get("OPTIONS", {})
            ok(f"SMTP configurado: {opcoes_smtp.get('host')} (usuário {opcoes_smtp.get('username')})")
            if not opcoes_smtp.get("password"):
                erro("EMAIL_HOST_PASSWORD está vazio no .env.")
            self.stdout.write("   Para testar o envio de verdade: "
                              "python manage.py testar_email seu@email.com")
        else:
            aviso("E-mail em MODO DE TESTE: as mensagens aparecem só no terminal do servidor e "
                  "NINGUÉM recebe nada. Preencha EMAIL_HOST_USER, EMAIL_HOST_PASSWORD e "
                  "EMAIL_FROM no .env e troque o bloco MAILERS do settings.py (veja o README).")

        self.stdout.write("\n== ARQUIVOS DO SISTEMA ==")
        js = settings.BASE_DIR / "static" / "js"
        antigos = []
        if js.exists():
            for arquivo in sorted(js.glob("*.js")):
                if arquivo.name == "api.js":
                    continue
                if "localStorage" in arquivo.read_text(encoding="utf-8", errors="ignore"):
                    antigos.append(arquivo.name)
            if not (js / "api.js").exists():
                erro("static/js/api.js não existe: o pacote não foi aplicado por completo.")
        if antigos:
            erro("Estes arquivos ainda guardam dados no navegador (versão antiga): " +
                 ", ".join(antigos) + ". Aplique o projeto_completo.zip.")
        else:
            ok("Os JS não usam mais o armazenamento do navegador para guardar dados")

        templates = settings.BASE_DIR / "templates"
        sem_api = []
        if templates.exists():
            for pagina in sorted(templates.glob("*/*.html")):
                texto = pagina.read_text(encoding="utf-8", errors="ignore")
                if "<script src" in texto and "api.js" not in texto:
                    sem_api.append(f"{pagina.parent.name}/{pagina.name}")
        if sem_api:
            erro("Páginas sem o api.js (ainda na versão antiga): " + ", ".join(sem_api))
        else:
            ok("Todas as páginas carregam o api.js")

        return self.fim(problemas)

    def fim(self, problemas):
        self.stdout.write("")
        if problemas:
            self.stdout.write(self.style.ERROR(f"{len(problemas)} problema(s) encontrado(s). Corrija na ordem acima."))
        else:
            self.stdout.write(self.style.SUCCESS("Tudo certo com o banco e os arquivos."))
