from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import connection

from setup.sqlscript import ler_comandos

TABELAS = ["reservas", "emprestimos", "usuarios", "livros", "categorias", "contas"]
VIEWS = ["vw_dashboard", "vw_emprestimos_abertos", "vw_titulos_em_uso", "vw_reservas_ativas"]
PROCEDURES = ["sp_emprestar", "sp_devolver", "sp_renovar", "sp_reservar", "sp_cancelar_reserva"]


class Command(BaseCommand):
    help = (
        "Cria as tabelas, views, procedures e os dados de teste da biblioteca "
        "lendo o biblioteca.sql, sem precisar do programa mysql."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--recriar",
            action="store_true",
            help="Apaga as tabelas da biblioteca (livros, alunos, empréstimos, reservas) e cria de novo.",
        )

    def handle(self, *args, **opcoes):
        caminho = settings.BASE_DIR / "biblioteca.sql"
        if not caminho.exists():
            raise CommandError("Não encontrei o arquivo biblioteca.sql na raiz do projeto.")

        existentes = set(connection.introspection.table_names())

        if "livros" in existentes and not opcoes["recriar"]:
            self.stdout.write(self.style.SUCCESS(
                "O banco da biblioteca já está preparado. "
                "Use --recriar se quiser apagar tudo e começar de novo."
            ))
            return

        if opcoes["recriar"]:
            resposta = input(
                "Isto APAGA livros, alunos, empréstimos e reservas. Digite SIM para continuar: "
            )
            if resposta.strip().upper() != "SIM":
                self.stdout.write("Cancelado.")
                return

        comandos = ler_comandos(caminho.read_text(encoding="utf-8"))

        with connection.cursor() as cursor:
            if opcoes["recriar"]:
                for nome in VIEWS:
                    cursor.execute(f"DROP VIEW IF EXISTS {nome}")
                for nome in PROCEDURES:
                    cursor.execute(f"DROP PROCEDURE IF EXISTS {nome}")
                for nome in TABELAS:
                    cursor.execute(f"DROP TABLE IF EXISTS {nome}")

            for numero, sql in enumerate(comandos, start=1):
                try:
                    cursor.execute(sql)
                except Exception as erro:
                    primeira = sql.strip().splitlines()[0][:80]
                    raise CommandError(
                        f"Falhou no comando {numero} ({primeira}): {erro}"
                    )

        self.stdout.write(self.style.SUCCESS(
            f"Banco preparado: {len(comandos)} comandos executados."
        ))
        self.stdout.write("Confira com: python manage.py diagnostico")
