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

- **Login e cadastro** do administrador (autenticação do Django, com senha criptografada);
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
├── biblioteca.sql   # Script do banco: tabelas, views, procedures e dados de teste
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

**4. Preparar o banco de dados**

Crie o usuário do projeto no MariaDB/MySQL (troque a senha):

```bash
sudo mariadb -e "CREATE USER 'biblioteca'@'localhost' IDENTIFIED BY 'troque_esta_senha'; GRANT ALL ON biblioteca_escolar.* TO 'biblioteca'@'localhost';"
```

Importe o script do banco:

```bash
sudo mariadb < biblioteca.sql
```

> ⚠️ O `biblioteca.sql` começa apagando o banco `biblioteca_escolar` e o recria do zero. Use-o apenas na primeira instalação. Rodá-lo de novo depois apaga todos os dados, e o `python manage.py migrate` precisa ser executado outra vez.

No MySQL (em vez de MariaDB), use `mysql -u root -p < biblioteca.sql`.

**5. Configurar o arquivo `.env`**

Crie um arquivo chamado `.env` na raiz do projeto, ao lado do `manage.py`:

```
DB_NAME=biblioteca_escolar
DB_USER=biblioteca
DB_PASSWORD=troque_esta_senha
DB_HOST=127.0.0.1
DB_PORT=3306
```

Use a mesma senha do passo anterior. Esse arquivo guarda senha e **não deve ser enviado ao GitHub**. Ele já é ignorado pelo `.gitignore`.

**6. Criar as tabelas do Django**

```bash
python manage.py migrate
```

**7. (Opcional) Criar um superusuário**

Para acessar a área administrativa do Django (`/admin/`):

```bash
python manage.py createsuperuser
```

**8. Rodar o projeto**

```bash
python manage.py runserver
```

Acesse [http://localhost:8000/](http://localhost:8000/) no navegador.

### Primeiro acesso

1. Na tela de login, clique em **Cadastre-se** e crie a conta do administrador;
2. Entre com o e-mail e a senha cadastrados.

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

- **`No module named 'django'`**: o ambiente virtual não está ativo. Rode `source .venv/bin/activate`.
- **`Access denied for user`**: usuário ou senha do `.env` não batem com os do banco.
- **`Unknown database`**: o `biblioteca.sql` ainda não foi importado.
- **`Can't connect to server`**: o MariaDB/MySQL não está rodando (no Linux, `sudo systemctl start mariadb`).
- **Falha ao instalar o `mysqlclient`**: faltam as bibliotecas de sistema listadas nos pré-requisitos.

## Licença

Este projeto está licenciado sob a licença MIT. Consulte o arquivo [LICENSE](LICENSE) para mais detalhes.

## Autores

- Darlan Vinícius Bune de Bezerra
- Lucas Rafael Nunes da Silva
- Jhonatan Gustavo da Silva Jandir
