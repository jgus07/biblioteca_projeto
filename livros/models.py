from django.db import models


class Categoria(models.Model):
    nome = models.CharField(max_length=60, unique=True)

    class Meta:
        managed = False
        db_table = "categorias"

    def __str__(self):
        return self.nome


class Livro(models.Model):
    codigo = models.CharField(max_length=10, unique=True)
    titulo = models.CharField(max_length=200)
    autor = models.CharField(max_length=150)
    ano = models.PositiveSmallIntegerField()
    editora = models.CharField(max_length=120)
    isbn = models.CharField(max_length=20, null=True, blank=True)
    categoria = models.ForeignKey(Categoria, on_delete=models.PROTECT)
    quantidade = models.PositiveIntegerField(default=1)
    quantidade_disponivel = models.PositiveIntegerField(default=1)
    localizacao = models.CharField(max_length=100, null=True, blank=True)
    descricao = models.TextField(null=True, blank=True)

    class Meta:
        managed = False
        db_table = "livros"

    @property
    def status(self):
        return "Disponível" if self.quantidade_disponivel > 0 else "Emprestado"

    def __str__(self):
        return f"{self.codigo} - {self.titulo}"
