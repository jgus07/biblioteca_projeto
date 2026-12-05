# 📚 Sistema de Gerenciamento de Biblioteca

## Descrição

O projeto consiste em um Sistema de Gerenciamento de Biblioteca, que abrange desde o cadastro do administrador responsável pelo acervo até o registro dos usuários autorizados a realizar empréstimos, proporcionando maior organização, agilidade e controle sobre os livros e suas movimentações.

## Objetivos

- Desenvolver um sistema para cadastro e gerenciamento do acervo bibliográfico;
- Permitir o cadastro e gerenciamento dos usuários da biblioteca;
- Automatizar o processo de empréstimo e devolução de exemplares;
- Registrar e controlar as datas de empréstimo e devolução dos materiais;
- Criar um histórico de movimentações realizadas pelos usuários;
- Facilitar a localização e consulta de títulos disponíveis no acervo;
- Reduzir perdas, extravios e inconsistências no controle dos livros;
- Melhorar a organização e a eficiência dos processos administrativos da biblioteca escolar;
- Proporcionar maior praticidade e agilidade no atendimento aos usuários.

## Funcionalidades

- **Login e cadastro** do administrador (autenticação do Django, senha criptografada e confirmação por e-mail);
- **Dashboard** com o total de exemplares, quantos estão disponíveis e quantos estão emprestados, além dos últimos livros cadastrados e pesquisa rápida;
- **Acervo:** cadastro de livros (com código gerado automaticamente), consulta com pesquisa por título, autor, código ou ISBN e tela de detalhes;
- **Usuários da biblioteca:** cadastro dos alunos/professores direto na tela de empréstimos, com limite de livros por pessoa e possibilidade de bloqueio;
- **Empréstimos:** vários livros por empréstimo, prazo de 7 dias, controle de estoque e bloqueio automático em caso de atraso ou limite excedido;
- **Devoluções:** baixa do empréstimo, retorno do exemplar ao estoque e aviso de atraso;
- **Renovações:** até 2 renovações de 7 dias, não permitidas com atraso ou quando outra pessoa reservou o livro;
- **Reservas:** fila de reservas para livros sem exemplares, com liberação automática quando o livro é devolvido;
- **Histórico:** todos os empréstimos ficam registrados no banco, mesmo depois da devolução (ainda não existe uma tela para consultá-los).

## Tecnologias utilizadas

- Python
- Django
- MariaDB / MySQL (banco de dados, com views e procedures)
- HTML / CSS / JavaScript
- Bootstrap 5 e Bootstrap Icons

## Estrutura do projeto

```
biblioteca_projeto/
├── dashboard/       # Painel com visão geral do sistema
├── livros/          # Acervo bibliográfico (models, páginas e API)
├── usuarios/        # Login, cadastro e usuários da biblioteca
├── emprestimos/     # Empréstimos, devoluções, renovações e reservas
├── setup/           # Configurações do projeto Django e rotas da API
├── static/          # Arquivos estáticos (css/ e js/)
├── templates/       # Templates HTML
├── biblioteca.sql   # Script do banco: tabelas, views, procedures e dados de teste (lido pelo comando carregar_banco)
├── manage.py
└── requirements.txt
```

### Como as partes se conectam

O JavaScript das telas (`static/js/`) conversa com o servidor por meio de uma API em JSON, em `/api/...`. O Django consulta o banco pelos models, e as regras de empréstimo, devolução, renovação e reserva ficam nas procedures do banco (`sp_emprestar`, `sp_devolver`, `sp_renovar`, `sp_reservar` e `sp_cancelar_reserva`).

As tabelas da biblioteca são criadas pelo `biblioteca.sql`, e os models usam `managed = False`. Por isso o `migrate` não cria nem altera essas tabelas, apenas as do próprio Django (login e sessões).

## Como executar o projeto

### Pré-requisitos

- Python 3.13 ou superior
- Git instalado
- Pip (gerenciador de pacotes do Python)
- MariaDB ou MySQL instalado e em execução
- Bibliotecas de sistema para compilar o `mysqlclient`:
  - Arch Linux: `sudo pacman -S --needed base-devel pkgconf mariadb-libs`
  - Debian/Ubuntu: `sudo apt install build-essential pkg-config python3-dev default-libmysqlclient-dev`
  - Windows: normalmente o `pip` já baixa o pacote pronto, sem precisar compilar
- Um editor de código, como o Visual Studio Code (opcional)

### Passo a passo

**1. Clonar o repositório**

```bash
git clone https://github.com/jgus07/biblioteca_projeto.git
cd biblioteca_projeto
```

**2. Criar o ambiente virtual**

```bash
python -m venv .venv
```

Ative o ambiente:

No Windows:

```bash
.venv\Scripts\activate
```

No Linux ou Mac:

```bash
source .venv/bin/activate
```

> O ambiente precisa ser ativado **a cada novo terminal**. Quando estiver ativo, o terminal mostra `(.venv)` no começo da linha.

**3. Instalar as dependências**

```bash
pip install -r requirements.txt
```

**4. Criar o banco e o usuário no MariaDB/MySQL (uma vez só)**

Entre no cliente do banco como administrador (`sudo mariadb` no Linux, `mysql -u root -p` no Windows, ou a aba de consultas do HeidiSQL) e rode, trocando a senha:

```sql
CREATE DATABASE biblioteca_escolar CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'biblioteca'@'localhost' IDENTIFIED BY 'troque_esta_senha';
GRANT ALL ON biblioteca_escolar.* TO 'biblioteca'@'localhost';
```

**5. Configurar o arquivo `.env`**

Crie um arquivo chamado `.env` na raiz do projeto, ao lado do `manage.py`:

```
DB_NAME=biblioteca_escolar
DB_USER=biblioteca
DB_PASSWORD=troque_esta_senha
DB_HOST=127.0.0.1
DB_PORT=3306
```

Use a mesma senha do passo anterior. Esse arquivo guarda senhas e **não deve ser enviado ao GitHub**. Ele já é ignorado pelo `.gitignore`. No Windows, confira que o arquivo se chama `.env` e não `.env.txt`.

**6. Criar as tabelas**

```bash
python manage.py migrate
python manage.py carregar_banco
```

O primeiro comando cria as tabelas do Django (contas de login e sessões). O segundo cria as tabelas da biblioteca, as procedures e os dados de teste, lendo o `biblioteca.sql`, e não precisa do programa `mysql` instalado no terminal. Se o banco já estiver preparado, ele avisa e não apaga nada.

**7. Conferir se está tudo certo**

```bash
python manage.py diagnostico
```

Ele testa a conexão, as tabelas, as procedures, a gravação no banco, o e-mail e se os arquivos do sistema são a versão nova. Cada problema aparece como `[ERRO]` com a explicação do que fazer.

**8. (Opcional) Criar um superusuário**

Para acessar a área administrativa do Django (`/admin/`):

```bash
python manage.py createsuperuser
```

**9. Rodar o projeto**

```bash
python manage.py runserver
```

Acesse [http://localhost:8000/](http://localhost:8000/) no navegador.

## Configurar o envio de e-mail

Ao se cadastrar, a pessoa recebe um e-mail com um link e só consegue entrar depois de clicar nele.

**Sem configuração** (modo de teste), o e-mail **não é enviado**: o Django imprime a mensagem no terminal onde o `runserver` está rodando, e o link de confirmação aparece lá. Serve para testar, mas ninguém recebe nada.

**Para enviar de verdade pelo Gmail:**

1. Na conta Google que vai enviar os e-mails, ative a **verificação em duas etapas**.
2. Acesse myaccount.google.com/apppasswords e crie uma **senha de app**. Ela tem 16 letras, e deve ser usada **sem espaços**. A senha normal da conta não funciona.
3. Acrescente ao `.env`:

```
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_HOST_USER=seuemail@gmail.com
EMAIL_HOST_PASSWORD=senhadeapp16letras
EMAIL_FROM="Biblioteca Escolar <seuemail@gmail.com>"
```

4. No `setup/settings.py`, o bloco `MAILERS` deve ser o do arquivo `settings_email.py.txt` deste pacote. O Django 6.1 usa `MAILERS` no lugar das antigas `EMAIL_HOST` e similares.
5. Reinicie o servidor e teste o envio:

```bash
python manage.py testar_email seuemail@gmail.com
```

Esse comando mostra o motivo exato se falhar (senha recusada, porta bloqueada etc.). Olhe também a caixa de **spam**.

### Primeiro acesso

1. Na tela de login, clique em **Cadastre-se** e crie a conta do administrador;
2. Abra o e-mail recebido e clique no link de confirmação;
3. Entre com o e-mail e a senha cadastrados.

## Dados de teste

O `biblioteca.sql` já cria **100 livros** de 8 categorias (códigos `L0001` a `L0100`) e **15 usuários** de teste (códigos `U0001` a `U0015`). Dois deles são professores, com limite de 5 livros, e o `U0012` está **bloqueado**, para testar essa regra.

Para testar rapidamente, na tela de empréstimos digite `U0001` no campo de usuário e `L0001` no de exemplar, e use os botões **Buscar**.

## Rotas principais

| Tela | Endereço |
|---|---|
| Login | `/` |
| Dashboard | `/dashboard/` |
| Adicionar livro | `/livros/` |
| Consultar livros | `/livros/novo/` |
| Empréstimos, devoluções, renovações e reservas | `/emprestimos/` |
| Administração do Django | `/admin/` |

A API fica em `/api/` e só responde a quem está logado.

## Problemas comuns

Em qualquer problema, comece por `python manage.py diagnostico`.

- **O e-mail de confirmação não chega:** provavelmente o `.env` não tem as variáveis `EMAIL_*`, e o sistema está em modo de teste (o link aparece no terminal do servidor). Siga a seção "Configurar o envio de e-mail" e use `python manage.py testar_email`.
- **Livros ou alunos não ficam salvos:** confira o resultado do `diagnostico`. Se ele apontar arquivos "da versão antiga", o pacote do projeto não foi aplicado por completo. Depois de atualizar, limpe o cache do navegador com `Ctrl+Shift+R`.
- **`No module named 'django'`**: o ambiente virtual não está ativo. Rode `source .venv/bin/activate`.
- **`Access denied for user`**: usuário ou senha do `.env` não batem com os do banco.
- **`Unknown database`**: o banco `biblioteca_escolar` ainda não foi criado (passo 4).
- **`Can't connect to server`**: o MariaDB/MySQL não está rodando (no Linux, `sudo systemctl start mariadb`).
- **Falha ao instalar o `mysqlclient`**: faltam as bibliotecas de sistema listadas nos pré-requisitos.

## Licença

Este projeto está licenciado sob a licença MIT. Consulte o arquivo [LICENSE](LICENSE) para mais detalhes.

## Autores

- Darlan Vinícius Bune de Bezerra
- Lucas Rafael Nunes da Silva
- Jhonatan Gustavo da Silva Jandir
