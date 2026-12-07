# Sistema de Voluntariado IFRS

Sistema monolítico para organizar ações de voluntariado (doação de sangue, arrecadação de alimentos, mutirões ambientais). Permite gerenciar voluntários e eventos sociais, com autenticação JWT e controle de acesso por perfil.

Projeto das Provas P1 e P2 de Desenvolvimento de Aplicações Corporativas, IFRS Campus Bento Gonçalves.

- **Aluno:** Felipe Somensi Duarte
- **Vídeo de apresentação:** [COLE_AQUI_O_LINK] (também em `video.txt`)

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Back-end | Node.js, Express 5 |
| Banco de dados | MySQL 8 |
| ORM | Prisma 7 (migrations e seed) |
| Autenticação | JWT (jsonwebtoken) e bcryptjs |
| Segurança | helmet, cors |
| Logs | Winston (logs estruturados em JSON) |
| Testes | Jest (unitários), Jest + Supertest (integração), Selenium WebDriver (E2E) |
| Documentação | Swagger (OpenAPI 3.0.3) e JSDoc |
| Qualidade | ESLint e Prettier |
| Front-end | React 19, Vite, React Router 7, Axios, Bootstrap 5 |

## Arquitetura

O back-end segue arquitetura em camadas:

```
backend/
├── prisma/
│   ├── schema.prisma   modelo de dados (User, Volunteer, Event, Registration)
│   ├── migrations/     histórico de migrations (versionado no Git)
│   └── seed.js         dados fictícios, pode ser executado várias vezes
├── src/
│   ├── config/         Prisma Client, logger (Winston) e Swagger
│   ├── controllers/    recebem a requisição, chamam o service e respondem
│   ├── docs/           schemas do OpenAPI
│   ├── middlewares/    JWT, autorização por perfil, log de requisições e erros
│   ├── models/         acesso ao banco de dados (Prisma)
│   ├── routes/         definição dos endpoints
│   ├── services/       regras de negócio
│   ├── utils/          AppError (erro com código HTTP)
│   └── app.js
├── tests/
│   ├── unit/           testes unitários dos services
│   ├── integration/    testes das rotas com Supertest
│   └── helpers/
└── server.js
frontend/
├── src/                telas em React
└── tests/e2e/          teste de ponta a ponta (Selenium)
```

| Camada | Responsabilidade |
|---|---|
| Routes | Liga cada endpoint a uma função do controller e aplica os middlewares |
| Controller | Traduz HTTP em chamadas ao service, sem regra de negócio |
| Service | Regras de negócio (validações, limite de voluntários, etc.) |
| Model | Único lugar com acesso ao banco (Prisma) |

O banco usa nomes em `snake_case` (`event_date`, `max_volunteers`). No código, o Prisma usa `camelCase` e o mapeamento é feito com `@map` no schema e nos Models, então a API e o front mantêm o formato `snake_case`.

## Instalação e execução

### Pré-requisitos

- Node.js 22.12 ou superior (desenvolvido e testado no Node 25)
- MySQL 8 em execução, com um usuário que possa criar bancos (o Prisma usa um banco temporário nas migrations)
- Google Chrome (apenas para o teste E2E)

### 1. Variáveis de ambiente

```bash
cd backend
copy .env.example .env      # no Linux/macOS: cp .env.example .env
```

Edite o `.env` e informe **usuário, senha e porta** do seu MySQL (`DB_USER`, `DB_PASSWORD`, `DB_PORT`).

### 2. Dependências, banco de dados e dados fictícios

```bash
npm install          # instala e gera o Prisma Client (script postinstall)
npm run db:migrate   # cria o banco e as tabelas a partir das migrations
npm run db:seed      # popula usuários, voluntários, eventos e inscrições
```

O seed é idempotente: pode ser executado novamente sem duplicar registros.

> **Alternativa em SQL puro:** o arquivo `scripts.txt` (na raiz) cria o banco, as tabelas e os mesmos dados fictícios. Use **uma** das duas formas no mesmo banco. Se usar o SQL, rode apenas `npx prisma generate` em vez de `db:migrate` e `db:seed`.

### 3. Back-end

```bash
npm run dev
```

O servidor sobe em `http://localhost:3000`.

### 4. Front-end

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

A aplicação abre em `http://localhost:5173`. O back-end precisa estar rodando na porta 3000.

#### Telas

| Rota | Acesso | Descrição |
|---|---|---|
| `/login` | Público | Login com e-mail e senha |
| `/` | Autenticado | Página inicial |
| `/events` | Público | Lista de eventos (admin vê criar, editar e excluir) |
| `/events/:id` | Público | Detalhe do evento e inscritos (admin inscreve voluntários) |
| `/events/new` e `/events/:id/edit` | Admin | Formulário de evento |
| `/volunteers` | Autenticado | Lista de voluntários (admin cadastra, edita e exclui) |
| `/volunteers/new` e `/volunteers/:id/edit` | Admin | Formulário de voluntário |

O token JWT fica no `localStorage` e um interceptor do Axios o envia em toda requisição. Esconder botões para usuários comuns é só recurso visual: a proteção real é feita pelo back-end (401 e 403).

## Comandos úteis

### Back-end (`backend/`)

| Comando | Função |
|---|---|
| `npm run dev` | Inicia o servidor com recarga automática |
| `npm start` | Inicia o servidor |
| `npm test` | Executa todos os testes (unitários e de integração) |
| `npm run test:unit` | Apenas os testes unitários |
| `npm run test:coverage` | Testes com relatório de cobertura |
| `npm run db:migrate` | Cria e aplica migrations |
| `npm run db:seed` | Executa o seed |
| `npm run db:reset` | Recria o banco do zero (apaga os dados) |
| `npm run db:studio` | Abre o Prisma Studio para ver os dados |
| `npm run lint` | Analisa o código com ESLint |
| `npm run format` | Formata o código com Prettier |

### Front-end (`frontend/`)

| Comando | Função |
|---|---|
| `npm run dev` | Inicia o front-end |
| `npm run test:e2e` | Executa o teste E2E com Selenium |
| `npm run lint` e `npm run format` | ESLint e Prettier |

## Usuários de teste

| E-mail | Senha | Perfil |
|---|---|---|
| admin@ifrs.edu.br | 123456 | admin |
| usuario@ifrs.edu.br | 123456 | user |

As senhas ficam no banco como hash bcrypt. Todo usuário criado em `POST /auth/register` recebe o perfil `user`; administradores são criados diretamente no banco ou pelo seed.

## Autenticação e autorização

1. `POST /auth/login` devolve um token JWT com payload `{ email, role }` e expiração configurável (`JWT_EXPIRES_IN`).
2. As rotas protegidas exigem o cabeçalho `Authorization: Bearer <token>`.
3. O middleware `authenticateToken` valida o token. O `authorizeRole('admin')` restringe a rota ao perfil admin.

## Endpoints

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| POST | `/auth/register` | Público | Cadastra usuário (perfil user) |
| POST | `/auth/login` | Público | Autentica e devolve o token |
| GET | `/dashboard` | Autenticado | Identifica o usuário logado |
| GET | `/events` | Público | Lista eventos |
| GET | `/events/:id` | Público | Busca um evento |
| POST | `/events` | Admin | Cria evento |
| PUT | `/events/:id` | Admin | Atualiza evento |
| DELETE | `/events/:id` | Admin | Exclui evento |
| GET | `/events/:id/volunteers` | Autenticado | Lista voluntários inscritos no evento |
| POST | `/events/:id/volunteers` | Admin | Inscreve um voluntário no evento |
| GET | `/volunteers` | Autenticado | Lista voluntários |
| GET | `/volunteers/:id` | Autenticado | Busca um voluntário |
| POST | `/volunteers` | Admin | Cadastra voluntário |
| PUT | `/volunteers/:id` | Admin | Atualiza voluntário |
| DELETE | `/volunteers/:id` | Admin | Exclui voluntário |

### Códigos HTTP utilizados

`200` sucesso, `201` criado, `204` excluído, `400` dados inválidos, `401` não autenticado, `403` sem permissão, `404` não encontrado, `409` conflito (e-mail repetido ou inscrição duplicada), `500` erro interno.

### Exemplo: login

```http
POST /auth/login
Content-Type: application/json

{ "email": "admin@ifrs.edu.br", "password": "123456" }
```

Resposta:

```json
{ "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." }
```

### Exemplo: criar evento (admin)

```http
POST /events
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Oficina de Reciclagem",
  "description": "Aprender a separar e reaproveitar materiais.",
  "location": "Campus Bento Gonçalves",
  "event_date": "2026-12-15",
  "max_volunteers": 6
}
```

## Regras de negócio

- Um evento não aceita mais voluntários do que `max_volunteers`. A inscrição além do limite retorna `400`.
- O mesmo voluntário não pode se inscrever duas vezes no mesmo evento (`409`).
- Não é possível reduzir o limite de um evento abaixo do número de voluntários já inscritos.
- Não é possível cadastrar dois voluntários com o mesmo e-mail (`409`).
- Excluir um evento ou voluntário remove também as inscrições relacionadas (exclusão em cascata no banco).

## Testes

| Tipo | Ferramenta | Onde | Como executar |
|---|---|---|---|
| Unitários | Jest | `backend/tests/unit` | `npm test` (em `backend/`) |
| Integração | Jest + Supertest | `backend/tests/integration` | `npm test` (em `backend/`) |
| Ponta a ponta | Selenium WebDriver | `frontend/tests/e2e` | `npm run test:e2e` (em `frontend/`) |

- **Unitários (50 testes):** cobrem os quatro services, com cenários de sucesso e de erro. Os Models são substituídos por mocks (`jest.mock`), então não precisam de banco.
- **Integração (39 testes):** chamam as rotas reais com Supertest (rotas, middleware JWT, controller e service), incluindo 401 sem token, 403 para usuário comum, 400, 404, 409 e o limite de voluntários. Apenas os Models são mockados.
- **E2E (6 cenários):** o Selenium abre o Chrome e testa o login: formulário, login válido, senha incorreta, usuário inexistente, proteção da rota sem login e logout.

Para o teste E2E, o MySQL (com o seed), o back-end (`localhost:3000`) e o front-end (`localhost:5173`) precisam estar no ar. Com `HEADLESS=true` o Chrome roda sem janela. Se o front subir em outra porta, use a variável `FRONT_URL`.

## Logs estruturados (Winston)

O logger fica em `backend/src/config/logger.js` e grava em dois destinos: o console e o arquivo `backend/logs/app.log` (JSON, rotação a cada 5 MB, até 3 arquivos).

- O middleware `requestLogger` registra o início e o fim de cada requisição (`request:start` e `request:finish`) com método, URL, status e duração, e devolve um `X-Request-Id` para rastrear a requisição.
- O `errorHandler` registra os erros (`request:error`) com a pilha de execução, mas responde ao cliente apenas uma mensagem genérica nos erros 500, sem expor detalhes internos.
- O nível do log segue o status: 5xx é `error`, 4xx é `warn` e o restante é `info`. O nível mínimo é configurado em `LOG_LEVEL`.
- Com `NODE_ENV=test` o logger fica silencioso.

## Documentação

- **Swagger UI:** `http://localhost:3000/api-docs`
- **Especificação OpenAPI (JSON):** `http://localhost:3000/openapi.json`
- **Requisições de exemplo:** `tests.rest` (extensão REST Client do VS Code). Rode primeiro os dois logins; os tokens são capturados automaticamente pelas demais requisições.
- **Código:** documentado com JSDoc nas camadas Model, Service e Controller.

## Limitações

- Não há funcionalidade para **cancelar a inscrição** de um voluntário em um evento.
- O Swagger documenta `/auth`, `/dashboard` e `/events`. 
- As rotas de `/volunteers` e de inscrições (`/events/:id/volunteers`) **não estão documentadas** no Swagger.
- A verificação do limite de voluntários e a gravação da inscrição **não ocorrem em uma única transação**. Com muitas inscrições simultâneas no mesmo evento, seria possível ultrapassar o limite.
- Os testes de integração mockam os Models: eles validam rotas, autenticação e regras de negócio, mas **não executam consultas no banco real**. A camada Prisma foi verificada manualmente e pelo teste E2E.
- O teste E2E cobre somente o login, e depende de o MySQL, o back-end e o front-end serem iniciados manualmente antes.
