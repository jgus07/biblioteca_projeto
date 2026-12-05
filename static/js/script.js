function mostrarCadastro() {

    document.getElementById("login").style.display = "none";
    document.getElementById("cadastro").style.display = "block";

}

function mostrarLogin() {

    document.getElementById("cadastro").style.display = "none";
    document.getElementById("login").style.display = "block";

}

async function oferecerReenvio(email, mensagem) {

    if (!confirm(mensagem + "\n\nDeseja receber um novo e-mail de confirmação?")) {

        return;

    }

    try {

        const resposta = await API.reenviarConfirmacao(email);

        alert(resposta.mensagem);

    } catch (erro) {

        alert(erro.message);

    }

}

async function cadastrar() {

    const nome = document.getElementById("nome").value.trim();
    const email = document.getElementById("emailCadastro").value.trim();
    const senha = document.getElementById("senhaCadastro").value;
    const confirmar = document.getElementById("confirmarSenha").value;

    if (nome === "" || email === "" || senha === "" || confirmar === "") {

        alert("Preencha todos os campos.");

        return;

    }

    if (senha !== confirmar) {

        alert("As senhas não coincidem.");

        return;

    }

    try {

        const resposta = await API.cadastro(nome, email, senha);

        if (resposta.enviado) {

            alert(
                resposta.mensagem +
                "\nAbra o e-mail e clique no link para ativar sua conta. " +
                "Se não encontrar, olhe também a caixa de spam."
            );

        } else {

            alert(resposta.mensagem);

        }

        document.getElementById("emailLogin").value = email;

        mostrarLogin();

    } catch (erro) {

        if (erro.codigo === "email_nao_confirmado") {

            await oferecerReenvio(email, erro.message);

        } else {

            alert(erro.message);

        }

    }

}

async function entrar() {

    const email = document.getElementById("emailLogin").value.trim();
    const senha = document.getElementById("senhaLogin").value;

    if (email === "" || senha === "") {

        alert("Informe e-mail e senha.");

        return;

    }

    try {

        await API.login(email, senha);

        window.location.href = ROTAS.dashboard;

    } catch (erro) {

        if (erro.codigo === "email_nao_confirmado") {

            await oferecerReenvio(email, erro.message);

        } else {

            alert(erro.message);

        }

    }

}

document.addEventListener("DOMContentLoaded", function () {

    ["emailLogin", "senhaLogin"].forEach(function (id) {

        document.getElementById(id).addEventListener("keydown", function (e) {

            if (e.key === "Enter") entrar();

        });

    });

    ["nome", "emailCadastro", "senhaCadastro", "confirmarSenha"].forEach(function (id) {

        document.getElementById(id).addEventListener("keydown", function (e) {

            if (e.key === "Enter") cadastrar();

        });

    });

    const confirmado = new URLSearchParams(location.search).get("confirmado");

    if (confirmado === "1") {

        alert("E-mail confirmado! Agora você já pode entrar.");

    } else if (confirmado === "0") {

        alert("Link de confirmação inválido ou expirado. Tente entrar para receber um novo link.");

    }

    if (confirmado !== null) {

        history.replaceState(null, "", location.pathname);

    }

});
