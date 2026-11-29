document.addEventListener("DOMContentLoaded", function () {

    atualizarDashboard();

    carregarUltimosLivros();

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


async function atualizarDashboard() {

    try {

        const dados = await API.dashboard();

        document.getElementById("totalLivros").textContent = dados.total_livros;

        document.getElementById("livrosDisponiveis").textContent = dados.disponiveis;

        document.getElementById("livrosEmprestados").textContent = dados.emprestados;

    } catch (erro) {

        console.error(erro);

    }

}


function tituloTabela(texto) {

    const titulo = document.querySelector(".card-header h5");

    if (titulo) {

        titulo.innerHTML = '<i class="bi bi-clock-history"></i> ' + esc(texto);

    }

}

function desenharLivros(livros) {

    const corpo = document.getElementById("tabelaLivros");

    if (livros.length === 0) {

        corpo.innerHTML =
            '<tr><td colspan="3" class="text-center text-body-secondary py-4">' +
            'Nenhum livro encontrado.</td></tr>';

        return;

    }

    corpo.innerHTML = livros.map(function (l) {

        const disponivel = l.quantidade_disponivel > 0;

        return '<tr>' +
            '<td>' + esc(l.titulo) + '</td>' +
            '<td>' + esc(l.autor) + '</td>' +
            '<td><span class="badge ' +
            (disponivel ? "bg-success" : "bg-warning text-dark") + '">' +
            (disponivel ? "Disponível" : "Emprestado") +
            ' (' + l.quantidade_disponivel + '/' + l.quantidade + ')' +
            '</span></td></tr>';

    }).join("");

}

async function carregarUltimosLivros() {

    try {

        const dados = await API.livros("", 5);

        tituloTabela("Últimos Livros");

        desenharLivros(dados.livros);

    } catch (erro) {

        console.error(erro);

    }

}

async function pesquisarLivro() {

    const termo = document.getElementById("pesquisa").value.trim();

    if (!termo) {

        carregarUltimosLivros();

        return;

    }

    try {

        const dados = await API.livros(termo, 10);

        tituloTabela("Resultados da pesquisa");

        desenharLivros(dados.livros);

    } catch (erro) {

        alert(erro.message);

    }

}


function verLivros() {

    window.location.href = ROTAS.consultarLivros;

}

function adicionarLivro() {

    window.location.href = ROTAS.addLivro;

}

function emprestarLivro() {

    window.location.href = ROTAS.emprestimos;

}

function statusLivro() {

    window.location.href = ROTAS.emprestimos + "#devolucoes";

}
