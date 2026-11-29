const PRAZO_DIAS = 7;
const MAX_RENOVACOES = 2;
const ST_RETIRADA = "Disponível para retirada";

let usuarioAtual = null;
let livroAtual = null;
let obrasSelecionadas = [];
let emprestimosAbertos = [];
let reservasAtivas = [];


// =========================================
// FUNÇÕES AUXILIARES

function campo(id) {

    return document.getElementById(id);

}

function valor(id) {

    return campo(id)?.value.trim() || "";

}

function preencher(id, conteudo) {

    if (campo(id)) {

        campo(id).value = conteudo ?? "";

    }

}

function normalizar(texto) {

    return String(texto ?? "").trim().toLowerCase();

}

function paraISO(data) {

    const mes = String(data.getMonth() + 1).padStart(2, "0");

    const dia = String(data.getDate()).padStart(2, "0");

    return data.getFullYear() + "-" + mes + "-" + dia;

}

function somarDias(iso, dias) {

    const data = new Date(iso + "T00:00:00");

    data.setDate(data.getDate() + dias);

    return paraISO(data);

}

function formatarData(iso) {

    if (!iso) return "—";

    const partes = iso.split("-");

    return partes[2] + "/" + partes[1] + "/" + partes[0];

}

function descreverVarios(lista, campoCodigo, campoNome) {

    const nomes = lista.slice(0, 5).map(function (x) {

        return x[campoNome] + " (" + x[campoCodigo] + ")";

    });

    return "Vários resultados: " + nomes.join(", ") +
        (lista.length > 5 ? "..." : "") +
        ". Digite o código para escolher um.";

}

function escolherUnico(lista, campoCodigo, campoNome, naoEncontrado) {

    if (lista.length === 0) {

        avisar(naoEncontrado, "danger");

        return null;

    }

    if (lista.length > 1) {

        avisar(descreverVarios(lista, campoCodigo, campoNome), "warning");

        return null;

    }

    return lista[0];

}


// -----------------------------------------
// AVISOS E CONFIRMAÇÃO

function avisar(mensagem, tipo) {

    tipo = tipo || "success";

    const el = document.createElement("div");

    el.className = "toast align-items-center border-0 text-bg-" + tipo;

    el.setAttribute("role", "alert");

    el.innerHTML =
        '<div class="d-flex">' +
        '<div class="toast-body" style="white-space:pre-line"></div>' +
        '<button type="button" class="btn-close' +
        (tipo === "warning" ? "" : " btn-close-white") +
        ' me-2 m-auto" data-bs-dismiss="toast" aria-label="Fechar"></button>' +
        '</div>';

    el.querySelector(".toast-body").textContent = mensagem;

    campo("toasts").appendChild(el);

    el.addEventListener("hidden.bs.toast", function () {

        el.remove();

    });

    new bootstrap.Toast(el, {
        delay: tipo === "danger" ? 6000 : 4000
    }).show();

}

function confirmar(titulo, mensagem, textoBotao, classeBotao) {

    return new Promise(function (resolve) {

        const modalEl = campo("modalConfirmar");

        const botao = campo("btnConfirmarModal");

        campo("modalConfirmarTitulo").textContent = titulo;

        campo("modalConfirmarTexto").textContent = mensagem;

        botao.textContent = textoBotao || "Confirmar";

        botao.className = "btn " + (classeBotao || "btn-primary");

        const modal = bootstrap.Modal.getOrCreateInstance(modalEl);

        let confirmado = false;

        function aoClicar() {

            confirmado = true;

            modal.hide();

        }

        botao.addEventListener("click", aoClicar, { once: true });

        modalEl.addEventListener("hidden.bs.modal", function () {

            botao.removeEventListener("click", aoClicar);

            resolve(confirmado);

        }, { once: true });

        modal.show();

    });

}


// =========================================
// INICIALIZAÇÃO

document.addEventListener("DOMContentLoaded", function () {

    preencherDatas();

    ligarEventos();

    abrirAbaDoHash();

    atualizarListaObras();

    renderTudo();

});

function preencherDatas() {

    const hoje = paraISO(new Date());

    preencher("dataEmprestimo", formatarData(hoje));

    preencher("dataDevolucao", formatarData(somarDias(hoje, PRAZO_DIAS)));

}

function ligarEventos() {

    function aoEnter(id, funcao) {

        campo(id).addEventListener("keydown", function (e) {

            if (e.key === "Enter") {

                e.preventDefault();

                funcao();

            }

        });

    }

    aoEnter("codigoUsuario", buscarUsuario);

    aoEnter("codigoExemplar", buscarExemplar);

    aoEnter("reservaLivro", reservarLivro);

    aoEnter("reservaUsuario", reservarLivro);

    campo("codigoUsuario").addEventListener("input", function () {

        if (usuarioAtual && valor("codigoUsuario") !== usuarioAtual.codigo) {

            limparUsuario(false);

        }

    });

    campo("codigoExemplar").addEventListener("input", function () {

        if (livroAtual && valor("codigoExemplar") !== livroAtual.codigo) {

            limparExemplar(false);

        }

    });

    campo("filtroDevolucao").addEventListener("input", desenharListas);

    campo("filtroRenovacao").addEventListener("input", desenharListas);

    document.querySelectorAll("#mainTabs button[data-bs-toggle='tab']")
        .forEach(function (botao) {

            botao.addEventListener("shown.bs.tab", function () {

                const aba = botao.getAttribute("data-bs-target").replace("#", "");

                history.replaceState(null, "", "#" + aba);

                renderTudo();

            });

        });

}

function abrirAbaDoHash() {

    const aba = location.hash.replace("#", "");

    if (["devolucoes", "renovacoes", "reservas"].includes(aba)) {

        mostrarAba(aba);

    }

}

function mostrarAba(nome) {

    const botao = campo(nome + "-tab");

    if (botao) bootstrap.Tab.getOrCreateInstance(botao).show();

}


// =========================================
// USUÁRIO

async function buscarUsuario() {

    const termo = valor("codigoUsuario");

    if (!termo) {

        avisar("Digite o código, CPF/RG ou nome do usuário.", "warning");

        return;

    }

    try {

        const dados = await API.usuarios(termo);

        const usuario = escolherUnico(
            dados.usuarios, "codigo", "nome",
            "Usuário não encontrado. Use o botão Novo para cadastrá-lo."
        );

        if (usuario) {

            definirUsuario(usuario);

        } else if (dados.usuarios.length === 0) {

            limparUsuario(false);

        }

    } catch (erro) {

        avisar(erro.message, "danger");

    }

}

function definirUsuario(usuario) {

    usuarioAtual = usuario;

    preencher("codigoUsuario", usuario.codigo);

    preencher("nomeCompletoUsuario", usuario.nome);

    preencher("documentoUsuario", usuario.cpf);

    preencher("sexoUsuario", usuario.sexo);

    preencher("grauUsuario", usuario.grau);

    preencher("turnoUsuario", usuario.turno);

    preencher("cursoUsuario", usuario.curso);

    atualizarResumoUsuario();

}

function usuarioImpedido(usuario) {

    if (usuario.status === "Bloqueado") {

        return "Este usuário está bloqueado para empréstimos.";

    }

    if (usuario.atrasos > 0) {

        return "Este usuário tem " + usuario.atrasos +
            " empréstimo(s) em atraso. Registre a devolução antes de emprestar.";

    }

    return "";

}

function atualizarResumoUsuario() {

    const aviso = campo("avisoUsuario");

    if (!usuarioAtual) {

        aviso.className = "alert d-none py-2";

        preencher("titulosEmprestimo", "");

        return;

    }

    preencher("titulosEmprestimo", usuarioAtual.em_uso + "/" + usuarioAtual.limite);

    const motivo = usuarioImpedido(usuarioAtual);

    if (motivo) {

        aviso.className = "alert alert-danger py-2";

        aviso.textContent = motivo;

    } else if (usuarioAtual.em_uso >= usuarioAtual.limite) {

        aviso.className = "alert alert-warning py-2";

        aviso.textContent = "Limite de " + usuarioAtual.limite +
            " livro(s) atingido. Registre devoluções para emprestar mais.";

    } else {

        aviso.className = "alert alert-success py-2";

        aviso.textContent = "Pode pegar mais " +
            (usuarioAtual.limite - usuarioAtual.em_uso) + " livro(s).";

    }

}

function limparUsuario(limparCodigo) {

    usuarioAtual = null;

    if (limparCodigo) preencher("codigoUsuario", "");

    ["nomeCompletoUsuario", "documentoUsuario", "sexoUsuario",
        "grauUsuario", "turnoUsuario", "cursoUsuario"]
        .forEach(function (id) { preencher(id, ""); });

    atualizarResumoUsuario();

}

async function refrescarUsuario() {

    if (!usuarioAtual) return;

    try {

        const dados = await API.usuarios(usuarioAtual.codigo);

        if (dados.usuarios.length) definirUsuario(dados.usuarios[0]);

    } catch (erro) {

        console.error(erro);

    }

}


// -----------------------------------------
// NOVO USUÁRIO (modal)

function abrirNovoUsuario() {

    ["nuNome", "nuDocumento", "nuSexo", "nuGrau", "nuTurno", "nuCurso"]
        .forEach(function (id) { preencher(id, ""); });

    preencher("nuLimite", 3);

    bootstrap.Modal.getOrCreateInstance(campo("modalNovoUsuario")).show();

}

async function salvarNovoUsuario() {

    const nome = valor("nuNome");

    if (!nome) {

        avisar("Informe o nome do usuário.", "warning");

        return;

    }

    try {

        const novo = await API.criarUsuario({

            nome: nome,

            cpf: valor("nuDocumento"),

            sexo: valor("nuSexo"),

            grau: valor("nuGrau"),

            turno: valor("nuTurno"),

            curso: valor("nuCurso"),

            limite: Number(valor("nuLimite")) || 3

        });

        bootstrap.Modal.getOrCreateInstance(campo("modalNovoUsuario")).hide();

        definirUsuario(novo);

        avisar("Usuário cadastrado. Código: " + novo.codigo);

    } catch (erro) {

        avisar(erro.message, "danger");

    }

}


// =========================================
// EXEMPLAR

async function buscarExemplar() {

    const termo = valor("codigoExemplar");

    if (!termo) {

        avisar("Digite o código, ISBN ou título do exemplar.", "warning");

        return;

    }

    try {

        const dados = await API.livros(termo, 20);

        const livro = escolherUnico(
            dados.livros, "codigo", "titulo", "Exemplar não encontrado."
        );

        if (livro) {

            definirExemplar(livro);

        } else if (dados.livros.length === 0) {

            limparExemplar(false);

        }

    } catch (erro) {

        avisar(erro.message, "danger");

    }

}

function definirExemplar(livro) {

    livroAtual = livro;

    preencher("codigoExemplar", livro.codigo);

    preencher("tituloExemplar", livro.titulo);

    preencher("ano", livro.ano);

    preencher("autorExemplar", livro.autor);

    preencher("editoraExemplar", livro.editora);

    preencher("isbnExemplar", livro.isbn);

    preencher("categoria", livro.categoria);

    preencher("localizacao", livro.localizacao);

    preencher(
        "disponibilidadeExemplar",
        livro.quantidade_disponivel + " de " + livro.quantidade
    );

    campo("quantidade").max = Math.max(livro.quantidade_disponivel, 1);

    if (livro.quantidade_disponivel <= 0) {

        avisar(
            "Sem exemplares disponíveis. Você pode reservar na aba Reservas.",
            "warning"
        );

    }

}

function limparExemplar(limparCodigo) {

    livroAtual = null;

    if (limparCodigo) preencher("codigoExemplar", "");

    ["tituloExemplar", "ano", "autorExemplar", "editoraExemplar",
        "isbnExemplar", "categoria", "localizacao", "disponibilidadeExemplar"]
        .forEach(function (id) { preencher(id, ""); });

    preencher("quantidade", 1);

    campo("quantidade").removeAttribute("max");

}


// =========================================
// OBRAS DO EMPRÉSTIMO (lista temporária)

async function adicionarObra() {

    if (!usuarioAtual) {

        avisar("Busque o usuário antes de adicionar obras.", "warning");

        return;

    }

    if (!livroAtual) {

        avisar("Busque um exemplar antes de adicionar.", "warning");

        return;

    }

    const motivo = usuarioImpedido(usuarioAtual);

    if (motivo) {

        avisar(motivo, "danger");

        return;

    }

    let livro;

    try {

        const dados = await API.livros(livroAtual.codigo, 1);

        livro = dados.livros[0];

    } catch (erro) {

        avisar(erro.message, "danger");

        return;

    }

    if (!livro) {

        avisar("Este livro não existe mais no acervo.", "danger");

        return;

    }

    const quantidade = Number(valor("quantidade") || 1);

    if (!Number.isInteger(quantidade) || quantidade < 1) {

        avisar("Informe uma quantidade válida.", "warning");

        return;

    }

    const existente = obrasSelecionadas.find(function (o) {

        return o.id === livro.id;

    });

    const jaNaLista = existente ? existente.quantidade : 0;

    const livres = livro.quantidade_disponivel - jaNaLista;

    if (quantidade > livres) {

        avisar(
            livres > 0
                ? "Só há " + livres + " exemplar(es) disponível(is) de \"" + livro.titulo + "\"."
                : "Sem exemplares disponíveis. Você pode reservar na aba Reservas.",
            "danger"
        );

        return;

    }

    const naLista = obrasSelecionadas.reduce(function (t, o) {

        return t + o.quantidade;

    }, 0);

    if (usuarioAtual.em_uso + naLista + quantidade > usuarioAtual.limite) {

        avisar(
            "Limite de " + usuarioAtual.limite + " livro(s) por usuário. " +
            "Em uso: " + usuarioAtual.em_uso + ", nesta lista: " + naLista + ".",
            "danger"
        );

        return;

    }

    if (existente) {

        existente.quantidade += quantidade;

    } else {

        obrasSelecionadas.push({

            id: livro.id,

            codigo: livro.codigo,

            titulo: livro.titulo,

            autor: livro.autor,

            quantidade: quantidade

        });

    }

    atualizarListaObras();

    limparExemplar(true);

    avisar("Obra adicionada ao empréstimo.");

}

function atualizarListaObras() {

    const lista = campo("obrasAdicionadas");

    if (obrasSelecionadas.length === 0) {

        lista.innerHTML =
            '<p class="text-body-secondary mb-0">' +
            'Nenhuma obra adicionada ainda. Busque um exemplar e use ' +
            '<strong>Adicionar obra</strong>.</p>';

        return;

    }

    let html =
        '<h6 class="text-primary mb-3">' +
        '<i class="bi bi-book-half"></i> Obras selecionadas</h6>' +
        '<div class="list-group">';

    obrasSelecionadas.forEach(function (obra, indice) {

        html +=
            '<div class="list-group-item d-flex justify-content-between align-items-center">' +
            '<div>' +
            '<strong>' + esc(obra.titulo) + '</strong><br>' +
            '<small class="text-body-secondary">' +
            esc(obra.autor) + ' | Código: ' + esc(obra.codigo) +
            ' | Quantidade: ' + obra.quantidade +
            '</small></div>' +
            '<button type="button" class="btn btn-sm btn-outline-danger" ' +
            'onclick="removerObra(' + indice + ')" title="Remover">' +
            '<i class="bi bi-trash"></i></button>' +
            '</div>';

    });

    html += '</div>';

    lista.innerHTML = html;

}

function removerObra(indice) {

    obrasSelecionadas.splice(indice, 1);

    atualizarListaObras();

}


// =========================================
// CONFIRMAR / CANCELAR EMPRÉSTIMO

async function confirmarEmprestimo() {

    if (!usuarioAtual) {

        avisar("Busque um usuário válido antes de continuar.", "warning");

        return;

    }

    const motivo = usuarioImpedido(usuarioAtual);

    if (motivo) {

        avisar(motivo, "danger");

        return;

    }

    if (obrasSelecionadas.length === 0) {

        avisar("Adicione pelo menos uma obra.", "warning");

        return;

    }

    const itens = obrasSelecionadas.map(function (o) {

        return { livro_id: o.id, quantidade: o.quantidade };

    });

    const total = obrasSelecionadas.reduce(function (t, o) {

        return t + o.quantidade;

    }, 0);

    const nome = usuarioAtual.nome;

    try {

        const resposta = await API.emprestar(usuarioAtual.id, itens);

        avisar(
            "Empréstimo registrado para " + nome + ".\n" +
            total + " obra(s). Devolução prevista: " +
            formatarData(resposta.data_prevista)
        );

        cancelarEmprestimo();

    } catch (erro) {

        avisar(erro.message, "danger");

        await refrescarUsuario();

    }

    await renderTudo();

}

function cancelarEmprestimo() {

    obrasSelecionadas = [];

    limparUsuario(true);

    limparExemplar(true);

    atualizarListaObras();

    preencherDatas();

}


// =========================================
// TABELAS: DEVOLUÇÕES E RENOVAÇÕES

function situacaoEmprestimo(e) {

    if (e.dias_atraso > 0) {

        return { texto: e.dias_atraso + " dia(s) de atraso", classe: "bg-danger" };

    }

    if (e.dias_atraso === 0) {

        return { texto: "Vence hoje", classe: "bg-warning text-dark" };

    }

    return { texto: "No prazo", classe: "bg-success" };

}

function renderAtivos(tbodyId, filtroId, modo) {

    const termo = normalizar(valor(filtroId));

    const lista = emprestimosAbertos.filter(function (e) {

        if (!termo) return true;

        return [e.codigo_usuario, e.nome_usuario, e.titulo, e.codigo_exemplar]
            .some(function (c) { return normalizar(c).includes(termo); });

    });

    const colunas = modo === "devolucao" ? 7 : 6;

    if (lista.length === 0) {

        campo(tbodyId).innerHTML =
            '<tr><td colspan="' + colunas + '" class="text-center text-body-secondary py-4">' +
            (termo ? "Nenhum empréstimo encontrado para este filtro."
                : "Nenhum empréstimo em aberto.") +
            '</td></tr>';

        return;

    }

    campo(tbodyId).innerHTML = lista.map(function (e) {

        const s = situacaoEmprestimo(e);

        const usuario =
            '<td><strong>' + esc(e.nome_usuario) + '</strong><br>' +
            '<small class="text-body-secondary">' + esc(e.codigo_usuario) + '</small></td>';

        const livro =
            '<td>' + esc(e.titulo) + '<br>' +
            '<small class="text-body-secondary">' + esc(e.codigo_exemplar) + '</small></td>';

        const situacao =
            '<td><span class="badge ' + s.classe + '">' + s.texto + '</span></td>';

        if (modo === "devolucao") {

            return '<tr>' + usuario + livro +
                '<td class="text-center">' + e.quantidade + '</td>' +
                '<td>' + formatarData(e.data_emprestimo) + '</td>' +
                '<td>' + formatarData(e.data_prevista) + '</td>' +
                situacao +
                '<td class="text-end">' +
                '<button class="btn btn-sm btn-outline-danger" onclick="devolver(' + e.id + ')">' +
                '<i class="bi bi-journal-arrow-down me-1"></i>Devolver</button></td></tr>';

        }

        return '<tr>' + usuario + livro +
            '<td>' + formatarData(e.data_prevista) + '</td>' +
            '<td class="text-center">' + e.renovacoes + '/' + MAX_RENOVACOES + '</td>' +
            situacao +
            '<td class="text-end">' +
            '<button class="btn btn-sm btn-outline-success" onclick="renovar(' + e.id + ')">' +
            '<i class="bi bi-arrow-repeat me-1"></i>Renovar</button></td></tr>';

    }).join("");

}

async function devolver(id) {

    const emprestimo = emprestimosAbertos.find(function (e) { return e.id === id; });

    if (!emprestimo) return;

    const ok = await confirmar(
        "Registrar devolução",
        emprestimo.titulo + " (" + emprestimo.quantidade + "x), emprestado a " +
        emprestimo.nome_usuario + ".",
        "Devolver",
        "btn-danger"
    );

    if (!ok) return;

    try {

        const resposta = await API.devolver(id);

        let mensagem = "Devolução registrada.";

        if (resposta.dias_atraso > 0) {

            mensagem += "\nDevolvido com " + resposta.dias_atraso + " dia(s) de atraso.";

        }

        if (resposta.reservas_liberadas.length) {

            mensagem += "\nReserva liberada para: " +
                resposta.reservas_liberadas.join(", ") + ".";

        }

        avisar(mensagem, resposta.dias_atraso > 0 ? "warning" : "success");

    } catch (erro) {

        avisar(erro.message, "danger");

    }

    await refrescarUsuario();

    await renderTudo();

}

async function renovar(id) {

    try {

        const resposta = await API.renovar(id);

        avisar("Renovado. Nova devolução: " + formatarData(resposta.data_prevista));

    } catch (erro) {

        avisar(erro.message, "danger");

    }

    await renderTudo();

}


// =========================================
// RESERVAS

async function reservarLivro() {

    const termoUsuario = valor("reservaUsuario");

    const termoLivro = valor("reservaLivro");

    if (!termoUsuario || !termoLivro) {

        avisar("Informe o usuário e o livro.", "warning");

        return;

    }

    try {

        const du = await API.usuarios(termoUsuario);

        const usuario = escolherUnico(du.usuarios, "codigo", "nome", "Usuário não encontrado.");

        if (!usuario) return;

        const dl = await API.livros(termoLivro, 20);

        const livro = escolherUnico(dl.livros, "codigo", "titulo", "Livro não encontrado.");

        if (!livro) return;

        await API.reservar(usuario.id, livro.id);

        preencher("reservaUsuario", "");

        preencher("reservaLivro", "");

        avisar("Reserva registrada para " + usuario.nome + ".");

        await renderTudo();

    } catch (erro) {

        avisar(erro.message, "danger");

    }

}

function renderReservas() {

    if (reservasAtivas.length === 0) {

        campo("tabelaReservas").innerHTML =
            '<tr><td colspan="5" class="text-center text-body-secondary py-4">' +
            'Nenhuma reserva ativa.</td></tr>';

        return;

    }

    campo("tabelaReservas").innerHTML = reservasAtivas.map(function (r) {

        const pronta = r.status === ST_RETIRADA;

        return '<tr>' +
            '<td><strong>' + esc(r.nome_usuario) + '</strong><br>' +
            '<small class="text-body-secondary">' + esc(r.codigo_usuario) + '</small></td>' +
            '<td>' + esc(r.titulo) + '<br>' +
            '<small class="text-body-secondary">' + esc(r.codigo_exemplar) + '</small></td>' +
            '<td>' + formatarData(r.data_reserva) + '</td>' +
            '<td><span class="badge ' + (pronta ? "bg-success" : "bg-warning text-dark") + '">' +
            esc(r.status) + '</span></td>' +
            '<td class="text-end">' +
            (pronta
                ? '<button class="btn btn-sm btn-success me-1" onclick="emprestarReserva(' + r.id + ')">' +
                '<i class="bi bi-journal-arrow-up me-1"></i>Emprestar</button>'
                : '') +
            '<button class="btn btn-sm btn-outline-danger" onclick="cancelarReserva(' + r.id + ')">' +
            '<i class="bi bi-x-lg me-1"></i>Cancelar</button></td></tr>';

    }).join("");

}

async function emprestarReserva(id) {

    const reserva = reservasAtivas.find(function (r) { return r.id === id; });

    if (!reserva) return;

    mostrarAba("emprestimos");

    cancelarEmprestimo();

    preencher("codigoUsuario", reserva.codigo_usuario);

    await buscarUsuario();

    preencher("codigoExemplar", reserva.codigo_exemplar);

    await buscarExemplar();

    window.scrollTo({ top: 0, behavior: "smooth" });

}

async function cancelarReserva(id) {

    const reserva = reservasAtivas.find(function (r) { return r.id === id; });

    if (!reserva) return;

    const ok = await confirmar(
        "Cancelar reserva",
        reserva.titulo + ", reservado por " + reserva.nome_usuario + ".",
        "Cancelar reserva",
        "btn-danger"
    );

    if (!ok) return;

    try {

        await API.cancelarReserva(id);

        avisar("Reserva cancelada.");

    } catch (erro) {

        avisar(erro.message, "danger");

    }

    await renderTudo();

}


// =========================================
// ATUALIZAR TELA

function atualizarBadges() {

    campo("badgeDevolucoes").textContent = emprestimosAbertos.length;

    campo("badgeReservas").textContent = reservasAtivas.length;

}

function desenharListas() {

    renderAtivos("tabelaDevolucoes", "filtroDevolucao", "devolucao");

    renderAtivos("tabelaRenovacoes", "filtroRenovacao", "renovacao");

    renderReservas();

    atualizarBadges();

}

async function renderTudo() {

    try {

        const resultados = await Promise.all([API.emprestimos(), API.reservas()]);

        emprestimosAbertos = resultados[0].emprestimos;

        reservasAtivas = resultados[1].reservas;

    } catch (erro) {

        avisar(erro.message, "danger");

        return;

    }

    desenharListas();

}
