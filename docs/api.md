# Contrato da API — Rede Conecta Voluntários (MVP / Fase 1)

Documentação oficial das rotas REST (Next.js App Router — Route Handlers) para integração do Front-end e testes automatizados.

---

## Convenções Gerais

- **Base URL local:** `http://localhost:3000/api`
- **Formato:** `Content-Type: application/json`
- **Autenticação:** Cookies HTTP-only gerenciados pelo Supabase Auth SSR (`@supabase/ssr`), gravados automaticamente em `/api/auth/login` (ou `/api/auth/register` quando a confirmação de e-mail estiver desabilitada).
- **Controle de Acesso (RBAC + RLS):**
  - Rotas restritas retornam **`401 Unauthorized`** se o usuário não estiver autenticado.
  - Rotas exclusivas de perfil (ex.: Voluntário tentando criar vaga ou acessar `/api/ongs/me`) retornam **`403 Forbidden`**.
- **Padrão de Erro:**
  ```json
  {
    "error": "Mensagem amigável descrevendo o erro.",
    "details": [
      { "campo": "quantidade_vagas", "mensagem": "Quantidade de vagas deve ser maior que zero." }
    ]
  }
  ```
- **Fallback de E-mails (Resend):** Quando `RESEND_API_KEY` não está configurada localmente, o sistema registra o e-mail no console do servidor e grava o registro na tabela `public.notificacao` com `status_envio: "Pendente"` e retorna `notificacao.fallback: true`.

---

## 1. Autenticação e Sessão

### `POST /api/auth/register`
Cadastra um novo **Voluntário** ou **ONG** no Supabase Auth, registra automaticamente `aceite_lgpd_em` e `aceite_lgpd_ip` (RNF03) e cria o perfil no PostgreSQL.

- **Acesso:** Público
- **Payload (Voluntário):**
  ```json
  {
    "tipo": "voluntario",
    "email": "maria@exemplo.com",
    "password": "SenhaForte123",
    "nome": "Maria Oliveira",
    "cpf": "123.456.789-01",
    "data_nascimento": "2000-08-15",
    "telefone": "(81) 99999-0000",
    "endereco": "Recife/PE",
    "aceite_lgpd": true
  }
  ```
- **Payload (ONG):**
  ```json
  {
    "tipo": "ong",
    "email": "contato@ongexemplo.org.br",
    "password": "SenhaForte123",
    "nome": "Instituto Solidário",
    "cnpj": "12.345.678/0001-90",
    "telefone": "(81) 98888-0000",
    "endereco": "Boa Vista, Recife/PE",
    "descricao": "Atuação em educação e cidadania.",
    "aceite_lgpd": true
  }
  ```
- **Respostas:**
  - `201 Created`: `{ "message": "...", "role": "voluntario" | "ong", "requiresEmailConfirmation": boolean, "perfil": { ... } }`
  - `400 Bad Request`: erro de validação Zod (ex.: `aceite_lgpd` falso, CPF/CNPJ inválido, senha < 8 caracteres)
  - `409 Conflict`: e-mail, CPF ou CNPJ já cadastrado

---

### `POST /api/auth/login`
Autentica o usuário e grava os cookies seguros de sessão.

- **Acesso:** Público
- **Payload:**
  ```json
  {
    "email": "ana.silva@exemplo.com",
    "password": "Teste@123"
  }
  ```
- **Respostas:**
  - `200 OK`: `{ "message": "Login realizado com sucesso.", "role": "voluntario" | "ong", "user": { "id": "...", "email": "..." }, "perfil": { ... } }`
  - `400 Bad Request`: JSON/campos inválidos
  - `401 Unauthorized`: credenciais incorretas

---

### `POST /api/auth/logout`
Encerra a sessão atual e remove os cookies de autenticação.

- **Acesso:** Autenticado (ou idempotente)
- **Respostas:**
  - `200 OK`: `{ "message": "Sessão encerrada com sucesso." }`

---

### `GET /api/auth/me`
Retorna o papel e os dados cadastrais do usuário autenticado.

- **Acesso:** Autenticado (`voluntario` ou `ong`)
- **Respostas:**
  - `200 OK`: `{ "role": "voluntario" | "ong", "user": { "id": "...", "email": "..." }, "perfil": { ... } }`
  - `401 Unauthorized`: sem sessão ativa

---

## 2. Catálogos de Domínio

### `GET /api/competencias`
Lista todas as competências disponíveis para criação e filtragem de vagas.

- **Acesso:** Público
- **Respostas:**
  - `200 OK`: `{ "competencias": [{ "id_competencia": 1, "nome": "Primeiros Socorros", "descricao": "..." }] }`

### `GET /api/status`
Lista os status padronizados de candidaturas (`Em análise`, `Aprovada`, `Rejeitada`, `Fila de espera`).

- **Acesso:** Público
- **Respostas:**
  - `200 OK`: `{ "status": [{ "id_status": 1, "descricao": "Em análise" }] }`

---

## 3. Perfis (ONGs e Voluntários)

### `GET /api/ongs/me` | `PATCH /api/ongs/me`
Consulta ou atualiza os dados da ONG autenticada (`nome`, `telefone`, `endereco`, `descricao`).

- **Acesso:** Somente **ONG** (`403` para Voluntário)
- **Payload (`PATCH`):**
  ```json
  {
    "nome": "Instituto Mãos Solidárias",
    "telefone": "(81) 99100-1001",
    "endereco": "Rua da Aurora, 450 — Recife/PE",
    "descricao": "Descrição atualizada da instituição."
  }
  ```
- **Respostas:** `200 OK` | `400 Bad Request` | `401 Unauthorized` | `403 Forbidden`

---

### `GET /api/voluntarios/me` | `PATCH /api/voluntarios/me`
Consulta ou atualiza os dados do voluntário autenticado (`nome`, `telefone`, `endereco`, `data_nascimento`).

- **Acesso:** Somente **Voluntário** (`403` para ONG)
- **Payload (`PATCH`):**
  ```json
  {
    "nome": "Ana Beatriz Silva",
    "telefone": "(81) 98811-2233",
    "endereco": "Espinheiro, Recife/PE",
    "data_nascimento": "1999-05-14"
  }
  ```
- **Respostas:** `200 OK` | `400 Bad Request` | `401 Unauthorized` | `403 Forbidden`

---

## 4. Vagas (RF01)

### `GET /api/vagas`
Lista vagas do catálogo público (`status_vaga = "Aberta"`) ou todas as vagas da própria ONG.

- **Acesso:** Público (ou **ONG** quando `minhas=true`)
- **Query Params:**
  - `q` *(opcional)*: busca textual em `titulo` e `descricao`
  - `competencia_id` *(opcional)*: filtra por ID de competência
  - `minhas=true` *(opcional, somente ONG)*: retorna todas as vagas da ONG autenticada
  - `status` *(opcional, apenas com `minhas=true`)*: `Aberta`, `Preenchida` ou `Encerrada`
- **Resposta (`200 OK`):**
  ```json
  {
    "total": 1,
    "vagas": [
      {
        "id_vaga": 1,
        "titulo": "Apoio na Cozinha Comunitária",
        "descricao": "...",
        "quantidade_vagas": 5,
        "vagas_preenchidas": 0,
        "carga_horaria": "4h/semana",
        "horario": "Sábados, das 07h30 às 11h30",
        "data_publicacao": "2026-04-01",
        "data_encerramento": "2026-05-01",
        "status_vaga": "Aberta",
        "ong_id_ong": 1,
        "ong": {
          "id_ong": 1,
          "nome": "Instituto Mãos Solidárias",
          "descricao": "...",
          "endereco": "Rua da Aurora, 450 — Recife/PE"
        },
        "competencias": [
          { "id_competencia": 7, "nome": "Culinária Comunitária", "descricao": "..." }
        ]
      }
    ]
  }
  ```

---

### `POST /api/vagas`
Publica uma nova vaga parametrizada e vincula suas competências (`VAGA_COMPETENCIA`).

- **Acesso:** Somente **ONG** (`403` para Voluntário)
- **Payload:**
  ```json
  {
    "titulo": "Apoio na Cozinha Comunitária",
    "descricao": "Preparo e organização de refeições solidárias aos sábados.",
    "quantidade_vagas": 5,
    "carga_horaria": "4h/semana",
    "horario": "Sábados, 07h30 às 11h30",
    "data_publicacao": "2026-04-01",
    "data_encerramento": "2026-05-15",
    "competencia_ids": [5, 7]
  }
  ```
- **Respostas:** `201 Created` | `400 Bad Request` | `401 Unauthorized` | `403 Forbidden`

---

### `GET /api/vagas/[id]`
Retorna os detalhes completos de uma vaga (incluindo `vagas_preenchidas` e competências).

- **Acesso:** Público para vagas `Aberta`; restrito à ONG dona ou voluntário inscrito para vagas `Preenchida`/`Encerrada`
- **Respostas:** `200 OK` | `400 Bad Request` | `404 Not Found`

### `PATCH /api/vagas/[id]`
Atualiza dados, status ou competências de uma vaga pertencente à ONG autenticada. Revalida RN03 caso `quantidade_vagas` seja reduzida.

- **Acesso:** Somente **ONG proprietária**
- **Respostas:** `200 OK` | `400 Bad Request` | `401 Unauthorized` | `403 Forbidden` | `404 Not Found`

### `DELETE /api/vagas/[id]`
Remove uma vaga pertencente à ONG autenticada.

- **Acesso:** Somente **ONG proprietária**
- **Respostas:** `200 OK` | `401 Unauthorized` | `403 Forbidden` | `404 Not Found`

---

## 5. Candidaturas e Regras de Negócio (RN01, RN03, RF02, RF03)

### `GET /api/candidaturas`
- **Se Voluntário:** lista suas próprias candidaturas com status atual, vaga, ONG e histórico de notificações.
- **Se ONG:** lista candidaturas recebidas em suas vagas (painel de triagem RF02), incluindo dados do voluntário, `dias_uteis_aguardando` e `sla_vencido` (RN02).
- **Query Params opcionais:** `vaga_id`, `status` (ex.: `Em análise`)
- **Respostas:** `200 OK` | `401 Unauthorized`

---

### `POST /api/candidaturas`
Submete a inscrição do voluntário autenticado em uma vaga aberta.

- **Acesso:** Somente **Voluntário** (`403` para ONG)
- **Regras aplicadas:**
  - **RN03:** bloqueia com `409 Conflict` se a vaga estiver `Preenchida`, `Encerrada` ou no limite de aprovados.
  - Impede candidatura duplicada na mesma vaga (`409 Conflict`).
  - **RN01:** dispara confirmação imediata por e-mail (Resend ou fallback local) e grava registro em `public.notificacao`.
- **Payload:**
  ```json
  {
    "vaga_id_vaga": 1,
    "observacao": "Disponível todos os sábados pela manhã."
  }
  ```
- **Respostas:**
  - `201 Created`: `{ "message": "...", "candidatura": { ... }, "notificacao": { "statusEnvio": "Enviada" | "Pendente", "fallback": boolean } }`
  - `400 Bad Request` | `401 Unauthorized` | `403 Forbidden` | `404 Not Found` | `409 Conflict`

---

### `PATCH /api/candidaturas/[id]`
Realiza a triagem de uma candidatura pela ONG proprietária da vaga (RF02).

- **Acesso:** Somente **ONG proprietária da vaga** (`403` para Voluntário, `404` para outra ONG)
- **Regras aplicadas:**
  - **RN03 (anti-overbooking):** impede aprovar se `aprovados >= quantidade_vagas` (`409 Conflict`).
  - **RN03 (bloqueio automático):** ao aprovar o último voluntário restante, atualiza automaticamente `vaga.status_vaga = "Preenchida"` e retorna `vagaStatus.foiBloqueadaAutomaticamente: true`.
  - **RF03:** envia notificação automática ao voluntário e grava em `public.notificacao`.
- **Payload:**
  ```json
  {
    "status": "Aprovada",
    "observacao": "Seja bem-vindo(a)! Nos encontramos no sábado às 07h30."
  }
  ```
  *(Valores aceitos em `status`: `"Em análise"`, `"Aprovada"`, `"Rejeitada"`, `"Fila de espera"`.)*
- **Respostas:** `200 OK` | `400 Bad Request` | `401 Unauthorized` | `403 Forbidden` | `404 Not Found` | `409 Conflict`

---

### `DELETE /api/candidaturas/[id]`
Permite ao voluntário cancelar sua própria candidatura.

- **Acesso:** Somente **Voluntário dono da candidatura**
- **Respostas:** `200 OK` | `401 Unauthorized` | `403 Forbidden` | `404 Not Found`

---

## 6. Cron Job — Alerta de SLA (RN02)

### `GET /api/cron/sla-candidaturas` | `POST /api/cron/sla-candidaturas`
Verifica todas as candidaturas ainda em `"Em análise"` cujo tempo decorrido ultrapassou **7 dias úteis**, dispara alerta por e-mail para a ONG responsável e registra `tipo = "alerta_sla"` em `public.notificacao` (idempotente: não envia alertas repetidos para a mesma candidatura).

- **Acesso:** Protegido por header obrigatório:
  ```http
  Authorization: Bearer <CRON_SECRET>
  ```
- **Agendamento sugerido (Vercel Cron — Etapa 5):** diário em dias úteis (`0 12 * * 1-5`, 09h BRT).
- **Resposta (`200 OK`):**
  ```json
  {
    "checked": 2,
    "slaDiasUteis": 7,
    "breached": 1,
    "alertsSent": 1,
    "skippedAlreadyAlerted": 0,
    "detalhes": [
      {
        "id_candidatura": 2,
        "ong_email": "contato@maossolidarias.org.br",
        "dias_uteis_decorridos": 9,
        "status_envio": "Pendente",
        "fallback": true
      }
    ]
  }
  ```
- **Erros:** `401 Unauthorized` (header ausente/inválido) | `500 Internal Server Error` (`CRON_SECRET` não configurado)
