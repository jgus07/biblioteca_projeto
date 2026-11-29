let livrosCache = [];

document.addEventListener("DOMContentLoaded", function () {

    carregarLivros("");

    const campo = document.getElementById("pesquisa");

    let espera = null;

    campo.addEventListener("input", function () {

        clearTimeout(espera);

        espera = setTimeout(pesquisarLivro, 300);

    });

    campo.addEventListener("keydown", function (e) {

        if (e.key === "Enter") {

            clearTimeout(espera);

            pesquisarLivro();

        }

    });

});

function pesquisarLivro() {

    carregarLivros(document.getElementById("pesquisa").value.trim());

}

async function carregarLivros(termo) {

    try {

        const dados = await API.livros(termo, 200);

        livrosCache = dados.livros;

        desenharLivros();

    } catch (erro) {

        document.getElementById("gradeLivros").innerHTML =
            '<div class="alert alert-danger">' + esc(erro.message) + '</div>';

    }

}

function desenharLivros() {

    const total = livrosCache.length;

    document.getElementById("contador").textContent =
        total + (total === 1 ? " livro" : " livros");

    const grade = document.getElementById("gradeLivros");

    if (total === 0) {

        grade.innerHTML =
            '<p class="text-body-secondary">Nenhum livro encontrado.</p>';

        return;

    }

    grade.innerHTML = livrosCache.map(function (l) {

        const disponivel = l.quantidade_disponivel > 0;

        return '<div class="card-livro">' +
            '<div class="capa-livro d-flex align-items-center justify-content-center bg-body-secondary">' +
            '<i class="bi bi-book fs-1 text-secondary"></i></div>' +
            '<div class="info-livro">' +
            '<span class="badge ' + (disponivel ? "disponivel" : "emprestado") + '">' +
            (disponivel ? "Disponível" : "Emprestado") + '</span>' +
            '<h3 class="titulo-livro">' + esc(l.titulo) + '</h3>' +
            '<p class="autor-livro">' + esc(l.autor) + '</p>' +
            '<p class="meta-livro">' + esc(l.categoria) + ' - ' + l.ano + '</p>' +
            '<button class="btn-detalhes" onclick="verDetalhes(' + l.id + ')">Ver Detalhes</button>' +
            '</div></div>';

    }).join("");

}

function verDetalhes(id) {

    const l = livrosCache.find(function (x) { return x.id === id; });

    if (!l) return;

    const campos = {
        mdTitulo: l.titulo,
        mdAutor: l.autor,
        mdEditora: l.editora,
        mdAno: l.ano,
        mdCategoria: l.categoria,
        mdIsbn: l.isbn || "—",
        mdCodigo: l.codigo,
        mdLocalizacao: l.localizacao || "—",
        mdExemplares: l.quantidade_disponivel + " disponível(is) de " + l.quantidade,
        mdDescricao: l.descricao || "Sem descrição."
    };

    Object.keys(campos).forEach(function (id) {

        document.getElementById(id).textContent = campos[id];

    });

    bootstrap.Modal.getOrCreateInstance(
        document.getElementById("modalDetalhes")
    ).show();

}
