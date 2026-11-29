from django.db import models


class Usuario(models.Model):
    codigo = models.CharField(max_length=10, unique=True)
    nome = models.CharField(max_length=120)
    cpf = models.CharField(max_length=20, null=True, blank=True, unique=True)
    sexo = models.CharField(max_length=15, null=True, blank=True)
    grau = models.CharField(max_length=40, null=True, blank=True)
    turno = models.CharField(max_length=15, null=True, blank=True)
    curso = models.CharField(max_length=80, null=True, blank=True)
    limite_emprestimos = models.PositiveSmallIntegerField(default=3)
    status = models.CharField(max_length=10, default="Ativo")

    class Meta:
        managed = False
        db_table = "usuarios"

    def __str__(self):
        return f"{self.codigo} - {self.nome}"
