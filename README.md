# Rede Conecta Voluntários — Projeto Integrador FICR (ADS)

Plataforma web **mobile-first** e acessível criada para eliminar o **gargalo de comunicação no voluntariado local**, conectando ONGs e voluntários com acompanhamento transparente de candidaturas desde a inscrição até a aprovação.

> Consulte o documento completo de arquitetura, regras de negócio e plano de execução em [`docs/BRIEFING.md`](./docs/BRIEFING.md).

---

## Stack Tecnológica

- **Front-end & API (Full-stack):** Next.js 15 LTS (App Router) + TypeScript + Tailwind CSS v4 + shadcn/ui
- **Banco de Dados, Auth e Storage:** Supabase (PostgreSQL + Auth + Row Level Security)
- **Validação de Dados:** Zod
- **Notificações:** Resend *(integrado na Etapa 3)*
- **Deploy & Cron Jobs:** Vercel

---

## Pré-requisitos

- **Node.js** 20+ (recomendado Node.js 22 LTS)
- **npm** 10+
- **Git** configurado com sua conta do GitHub

---

## Como Rodar o Projeto Localmente

1. **Clone o repositório:**
   ```bash
   git clone https://github.com/Joshua-Brito/Projeto_Integrador_FICR.git
   cd Projeto_Integrador_FICR
   ```

2. **Instale as dependências com npm:**
   ```bash
   npm install
   ```

3. **Configure as variáveis de ambiente:**
   ```bash
   cp .env.example .env.local
   ```
   Preencha o arquivo `.env.local` com as chaves do projeto (Supabase, Resend, etc.).
   > **Atenção:** nunca faça commit do `.env.local` nem coloque senhas/tokens diretamente no código.

4. **Inicie o servidor de desenvolvimento:**
   ```bash
   npm run dev
   ```
   Acesse `http://localhost:3000`.

### Scripts Disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor local com Turbopack |
| `npm run build` | Gera o build de produção do Next.js |
| `npm run start` | Executa o build de produção localmente |
| `npm run lint` | Executa o ESLint nas regras do Next.js e TypeScript |
| `npm run typecheck` | Valida a tipagem TypeScript (`tsc --noEmit`) |
| `npm test` | Executa a suíte de testes automatizados (Vitest) |

---

## Documentação Complementar

- [Briefing Técnico e Arquitetura (`docs/BRIEFING.md`)](./docs/BRIEFING.md)
- [Contrato Oficial da API (`docs/api.md`)](./docs/api.md)
- [Guia de Deploy — Supabase, Resend e Vercel (`docs/DEPLOY.md`)](./docs/DEPLOY.md)
- [Banco de Dados e Migrations (`supabase/README.md`)](./supabase/README.md)

---

## Estrutura de Pastas

```text
├── docs/                  # Documentação técnica (BRIEFING.md, api.md e DEPLOY.md)
├── public/                # manifest.webmanifest e ícones leves do PWA
├── supabase/              # Migrations SQL (8 tabelas + RLS), seed.sql e guia
├── tests/                 # Testes automatizados Vitest (RN01, RN02, RN03, Zod e RBAC)
└── src/
    ├── app/               # Páginas (App Router) e Route Handlers em src/app/api/
    ├── components/
    │   ├── ui/            # Componentes base do shadcn/ui
    │   └── layout/        # Barra de acessibilidade, Navbar RBAC e rodapé
    ├── lib/
    │   ├── auth/          # RBAC no servidor (requireAuth, requireOng, requireVoluntario)
    │   ├── business/      # Regras RN02 (SLA 7 dias úteis) e RN03 (bloqueio automático)
    │   ├── supabase/      # Clientes Supabase SSR (browser, server, admin e middleware)
    │   ├── notifications/ # Serviço de notificações (Resend + fallback local seguro)
    │   ├── validations/   # Schemas Zod compartilhados
    │   └── utils.ts       # Utilitário cn()
    ├── types/             # Tipos TypeScript de domínio e banco
    └── middleware.ts      # Atualização de sessão Supabase Auth e proteção RBAC de rotas
```

---

## Guia de Contribuição Git (Equipe de 8 Pessoas)

Para evitar conflitos e manter o histórico limpo durante o trabalho em paralelo, toda a equipe deve seguir este fluxo:

### 1. Estratégia de Branches
- `main`: código estável pronto para produção/apresentação. **Nunca commitar diretamente na `main`.**
- `develop`: branch de integração das entregas concluídas da sprint/etapa.
- `feature/<nome-curto>`: novas funcionalidades (ex.: `feature/cadastro-vagas`, `feature/triagem-ong`).
- `fix/<nome-curto>`: correções de bugs (ex.: `fix/validacao-cpf`).
- `setup/<nome-curto>` ou `docs/<nome-curto>`: configurações de projeto e documentação.

### 2. Passo a Passo para Trabalhar em uma Tarefa

```bash
# 1. Atualize sua branch base (develop)
git checkout develop
git pull origin develop

# 2. Crie sua branch de trabalho
git checkout -b feature/minha-tarefa

# 3. Faça commits pequenos e claros usando Conventional Commits
git add .
git commit -m "feat(vagas): adiciona formulário de publicação de vaga"

# 4. Antes de abrir PR, valide testes, lint, tipagem e build
npm test
npm run lint
npm run typecheck
npm run build

# 5. Envie sua branch para o GitHub
git push -u origin feature/minha-tarefa
```

### 3. Padrão de Commits (Conventional Commits)
Use prefixos objetivos:
- `feat:` nova funcionalidade
- `fix:` correção de bug
- `docs:` documentação (`README.md`, `docs/`)
- `chore:` configurações, dependências e setup
- `refactor:` refatoração sem alterar comportamento
- `test:` criação ou ajuste de testes

### 4. Regras de Pull Request (PR)
- Abra o PR apontando para `develop` (e de `develop` para `main` ao fechar cada etapa).
- Descreva brevemente **o que foi feito** e **como testar**.
- Solicite revisão de pelo menos **1 colega da equipe** antes de fazer merge.
- Nunca inclua arquivos `.env.local` ou credenciais no PR.

---

## Plano de Execução (MVP — Fase 1)

- [x] **Etapa 1** — Estrutura do Repositório e Setup Base
- [x] **Etapa 2** — Banco de Dados (Supabase Migrations, RLS e Seeds)
- [x] **Etapa 3** — Contrato de API, Auth e Regras de Negócio (RN01, RN02, RN03 + Resend)
- [x] **Etapa 4** — Front-end Mobile-First e Acessível (PWA, Alto Contraste, Ajuste de Fonte)
- [x] **Etapa 5** — Testes, QA e Preparação para Deploy na Vercel
