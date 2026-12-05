function lerCsrf() {

    const cookie = document.cookie.match(/csrftoken=([^;]+)/);

    return cookie ? decodeURIComponent(cookie[1]) : "";

}

async function chamarApi(url, opcoes) {

    const { body, ...resto } = opcoes || {};

    const resposta = await fetch(url, {

        credentials: "same-origin",

        ...resto,

        headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": lerCsrf()
        },

        body: body !== undefined ? JSON.stringify(body) : undefined

    });

    if (resposta.status === 401 && location.pathname !== ROTAS.login) {

        window.location.href = ROTAS.login;

        throw new Error("Sessão expirada. Faça login novamente.");

    }

    const dados = await resposta.json().catch(function () {

        return {};

    });

    if (!resposta.ok) {

        const erro = new Error(dados.erro || "Erro no servidor.");

        erro.codigo = dados.codigo;

        throw erro;

    }

    return dados;

}

function enviar(url, corpo) {

    return chamarApi(url, { method: "POST", body: corpo || {} });

}

const API = {

    login: (email, senha) => enviar("/api/login/", { email, senha }),

    logout: () => enviar("/api/logout/"),

    cadastro: (nome, email, senha) => enviar("/api/cadastro/", { nome, email, senha }),

    reenviarConfirmacao: (email) => enviar("/api/reenviar-confirmacao/", { email }),

    eu: () => chamarApi("/api/eu/"),

    dashboard: () => chamarApi("/api/dashboard/"),

    livros: (q, limite) =>
        chamarApi("/api/livros/?q=" + encodeURIComponent(q || "") +
            "&limite=" + (limite || 200)),

    criarLivro: (dados) => enviar("/api/livros/", dados),

    usuarios: (q) => chamarApi("/api/usuarios/?q=" + encodeURIComponent(q)),

    criarUsuario: (dados) => enviar("/api/usuarios/", dados),

    emprestimos: () => chamarApi("/api/emprestimos/"),

    emprestar: (usuarioId, itens) =>
        enviar("/api/emprestimos/", { usuario_id: usuarioId, itens: itens }),

    devolver: (id) => enviar("/api/emprestimos/" + id + "/devolver/"),

    renovar: (id) => enviar("/api/emprestimos/" + id + "/renovar/"),

    reservas: () => chamarApi("/api/reservas/"),

    reservar: (usuarioId, livroId) =>
        enviar("/api/reservas/", { usuario_id: usuarioId, livro_id: livroId }),

    cancelarReserva: (id) => enviar("/api/reservas/" + id + "/cancelar/")

};


// Funções usadas por várias telas

function esc(texto) {

    return String(texto ?? "").replace(/[&<>"']/g, function (c) {

        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[c];

    });

}

function aplicarTema() {

    const tema = localStorage.getItem("tema");

    if (tema) {

        document.body.setAttribute("data-bs-theme", tema);

    }

}

function alternarTema() {

    const novo = document.body.getAttribute("data-bs-theme") === "dark"
        ? "light"
        : "dark";

    document.body.setAttribute("data-bs-theme", novo);

    localStorage.setItem("tema", novo);

}

async function sair() {

    try {

        await API.logout();

    } catch (erro) {

        console.error(erro);

    }

    window.location.href = ROTAS.login;

}

async function carregarNomeUsuario() {

    const el = document.getElementById("nomeUsuario");

    if (!el) return;

    try {

        const dados = await API.eu();

        const icone = el.querySelector("i");

        el.textContent = "";

        if (icone) el.append(icone, " ");

        el.append(dados.nome);

    } catch (erro) {

        console.error(erro);

    }

}

document.addEventListener("DOMContentLoaded", function () {

    aplicarTema();

    carregarNomeUsuario();

});
