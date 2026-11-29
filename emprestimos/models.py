from django.db import models


class Emprestimo(models.Model):
    usuario = models.ForeignKey("usuarios.Usuario", on_delete=models.PROTECT)
    livro = models.ForeignKey("livros.Livro", on_delete=models.PROTECT)
    quantidade = models.PositiveIntegerField(default=1)
    data_emprestimo = models.DateField()
    data_prevista = models.DateField()
    data_devolucao = models.DateField(null=True, blank=True)
    renovacoes = models.PositiveSmallIntegerField(default=0)
    status = models.CharField(max_length=12, default="Emprestado")

    class Meta:
        managed = False
        db_table = "emprestimos"


class Reserva(models.Model):
    usuario = models.ForeignKey("usuarios.Usuario", on_delete=models.PROTECT)
    livro = models.ForeignKey("livros.Livro", on_delete=models.PROTECT)
    data_reserva = models.DateField()
    status = models.CharField(max_length=30, default="Aguardando")

    class Meta:
        managed = False
        db_table = "reservas"
