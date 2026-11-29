const form = document.getElementById("formLivro");
const mensagem = document.getElementById("mensagem");

function mostrarMensagem(tipo, icone, titulo, texto) {

    mensagem.className = "alert alert-" + tipo + " mt-4";

    mensagem.textContent = "";

    const i = document.createElement("i");
    i.className = "bi " + icone;

    const forte = document.createElement("strong");
    forte.textContent = " " + titulo + " ";

    mensagem.append(i, forte, texto);

}

form.addEventListener("submit", async function (event) {

    event.preventDefault();

    const botao = form.querySelector("button[type='submit']");

    const livro = {

        titulo: document.getElementById("titulo").value.trim(),

        autor: document.getElementById("autor").value.trim(),

        ano: document.getElementById("ano").value,

        editora: document.getElementById("editora").value.trim(),

        isbn: document.getElementById("isbn").value.trim(),

        categoria: document.getElementById("categoria").value,

        quantidade: document.getElementById("quantidade").value,

        localizacao: document.getElementById("localizacao").value.trim(),

        descricao: document.getElementById("descricao").value.trim()

    };

    botao.disabled = true;

    try {

        const criado = await API.criarLivro(livro);

        mostrarMensagem(
            "success",
            "bi-check-circle-fill",
            "Livro cadastrado!",
            'O livro "' + criado.titulo + '" (código ' + criado.codigo +
            ") foi adicionado com sucesso."
        );

        form.reset();

        setTimeout(function () {

            window.location.href = ROTAS.dashboard;

        }, 1500);

    } catch (erro) {

        mostrarMensagem("danger", "bi-exclamation-triangle-fill", "Erro:", erro.message);

        botao.disabled = false;

    }

});
