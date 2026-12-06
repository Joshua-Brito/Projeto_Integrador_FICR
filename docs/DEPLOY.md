# Guia de Deploy e Configuração — Rede Conecta Voluntários

Passo a passo objetivo para colocar a **Fase 1 (MVP)** em produção conectando **GitHub + Supabase + Resend + Vercel**.

---

## 1. Criar e Configurar o Projeto no Supabase

1. Acesse [supabase.com](https://supabase.com), faça login e clique em **New project**.
2. Escolha o nome (ex.: `rede-conecta-voluntarios`), região **South America (São Paulo)** e salve a senha do banco em local seguro.
3. No menu lateral, vá em **Project Settings > API** e copie:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon / public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role key** → `SUPABASE_SERVICE_ROLE_KEY` *(nunca exponha esta chave no client nem no Git)*

### Aplicar as Migrations e o Seed

No painel do Supabase, abra **SQL Editor > New query** e execute os arquivos **nesta ordem exata**:

1. `supabase/migrations/20260401000001_initial_schema.sql` — cria as 8 tabelas, constraints (`PK`, `FK`, `UNIQUE`, `CHECK`), índices e trigger de atualização.
2. `supabase/migrations/20260401000002_rls_policies.sql` — ativa Row Level Security (RLS) nas 8 tabelas e cria as políticas por perfil (`Voluntário` vs. `ONG`).
3. **Dados iniciais obrigatórios:**
   - **Em desenvolvimento / homologação / apresentação da faculdade:** execute `supabase/seed.sql` (cria os 4 status padrões, 8 competências e usuários/vagas fictícios de teste).
   - **Em produção real (sem usuários fictícios):** execute apenas os blocos **1 (`public.status`)** e **2 (`public.competencia`)** do `supabase/seed.sql`.

### Ajustar Autenticação (Supabase Auth)

1. Vá em **Authentication > URL Configuration**:
   - **Site URL:** `https://seu-projeto.vercel.app` (ou `http://localhost:3000` em desenvolvimento).
   - **Redirect URLs:** adicione `https://seu-projeto.vercel.app/**` e `http://localhost:3000/**`.
2. *(Opcional para facilitar testes acadêmicos)* Em **Authentication > Providers > Email**, você pode desabilitar **Confirm email** se quiser que o cadastro faça login imediato sem exigir clique no e-mail de confirmação.

---

## 2. Configurar o Resend (Notificações por E-mail — Opcional em Dev)

> **Modo Local / Fallback:** Se `RESEND_API_KEY` não for preenchida, o sistema **não quebra** — ele registra o e-mail no console do servidor e grava a notificação na tabela `public.notificacao` com `status_envio = "Pendente"`.

Para disparar e-mails reais em produção:
1. Crie uma conta gratuita em [resend.com](https://resend.com).
2. Em **API Keys**, gere uma chave (`re_...`) → `RESEND_API_KEY`.
3. Em **Domains**, valide seu domínio (ou use `onboarding@resend.dev` apenas para testes enviados ao próprio e-mail cadastrado na conta Resend) → `RESEND_FROM_EMAIL`.

---

## 3. Gerar o Segredo do Cron Job (RN02)

Gere uma string aleatória segura (32+ bytes) para proteger `/api/cron/sla-candidaturas`:

```bash
openssl rand -hex 32
```

Guarde o valor gerado para preencher `CRON_SECRET`.

---

## 4. Conectar o Repositório GitHub e Subir na Vercel

1. Acesse [vercel.com](https://vercel.com) e clique em **Add New > Project**.
2. Importe o repositório `Joshua-Brito/Projeto_Integrador_FICR` (branch de produção: `main`).
3. Em **Environment Variables**, cadastre todas as chaves abaixo (para **Production** e **Preview**):

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Sim | URL pública da aplicação (ex.: `https://rede-conecta.vercel.app`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Sim | URL do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Sim | Chave pública anônima do Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Sim | Chave administrativa do Supabase (somente servidor) |
| `CRON_SECRET` | Sim | Token Bearer usado pela Vercel para acionar o Cron Job da RN02 |
| `RESEND_API_KEY` | Opcional | Chave do Resend (sem ela, ativa o fallback seguro) |
| `RESEND_FROM_EMAIL` | Opcional | Remetente verificado (padrão `onboarding@resend.dev`) |

4. Clique em **Deploy**.
5. **Verificação do Cron Job (RN02):**
   - O arquivo `vercel.json` na raiz agenda automaticamente `GET /api/cron/sla-candidaturas` todos os dias às **12h UTC (09h BRT)**.
   - A Vercel envia automaticamente o header `Authorization: Bearer <CRON_SECRET>` nas execuções agendadas.
   - Para testar manualmente após o deploy:
     ```bash
     curl -i \
       -H "Authorization: Bearer SEU_CRON_SECRET" \
       https://seu-projeto.vercel.app/api/cron/sla-candidaturas
     ```

---

## 5. Checklist de QA Pós-Deploy

- [ ] **Acessibilidade (RNF01):** Testar toggle de **Alto Contraste** e botões **A- / A+** no topo e recarregar a página (preferências devem persistir).
- [ ] **PWA / Mobile (RNF02):** Abrir `/manifest.webmanifest` no navegador e validar responsividade em tela 360px–414px.
- [ ] **Cadastro + LGPD (RNF03):** Cadastrar 1 ONG e 1 Voluntário confirmando o bloqueio sem o checkbox LGPD e conferindo `aceite_lgpd_em` e `aceite_lgpd_ip` no banco.
- [ ] **RBAC / RLS (RNF03):** Logado como Voluntário, tentar acessar `/ong` (deve redirecionar) e `GET /api/ongs/me` (deve retornar `403`).
- [ ] **Fluxo 3 Cliques + RN01:** Catálogo → Detalhe da Vaga → Confirmar Candidatura → validar notificação imediata em `public.notificacao`.
- [ ] **Triagem + RN03 + RF03:** Como ONG, aprovar candidatos até atingir `quantidade_vagas` e confirmar que a vaga passa automaticamente para `"Preenchida"` e bloqueia novas aprovações/inscrições.
- [ ] **SLA 7 Dias Úteis (RN02):** Acionar `/api/cron/sla-candidaturas` com `CRON_SECRET` e confirmar alerta na tabela `public.notificacao` (`tipo = 'alerta_sla'`) sem duplicação em reexecuções.
