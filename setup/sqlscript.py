import re

IGNORAR = re.compile(r"^\s*(DROP\s+DATABASE|CREATE\s+DATABASE|USE)\b", re.I)


def ler_comandos(texto):
    comandos = []
    delimitador = ";"
    atual = []
    pulando = False

    for linha in texto.splitlines():
        marca = linha.strip()

        if marca.upper().startswith("DELIMITER "):
            delimitador = marca.split(None, 1)[1].strip()
            continue

        if not atual:
            if IGNORAR.match(linha):
                pulando = True
            if not marca:
                continue

        atual.append(linha)

        if marca.endswith(delimitador):
            comando = "\n".join(atual).rstrip()
            comando = comando[: -len(delimitador)].rstrip()
            atual = []
            if pulando:
                pulando = False
                continue
            if comando:
                comandos.append(comando)

    return comandos
