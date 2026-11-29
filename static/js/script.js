function mostrarCadastro() {

    document.getElementById("login").style.display = "none";
    document.getElementById("cadastro").style.display = "block";

}

function mostrarLogin() {

    document.getElementById("cadastro").style.display = "none";
    document.getElementById("login").style.display = "block";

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

        await API.cadastro(nome, email, senha);

        alert("Cadastro realizado com sucesso!");

        mostrarLogin();

    } catch (erro) {

        alert(erro.message);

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

        alert(erro.message);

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

});
