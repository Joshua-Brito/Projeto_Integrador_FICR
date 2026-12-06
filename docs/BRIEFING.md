# BRIEFING TÉCNICO E PLANO DE EXECUÇÃO — REDE CONECTA VOLUNTÁRIOS

## 1. Papel e Modo de Trabalho
Atue como Arquiteto de Software Sênior e Tech Lead. Vamos desenvolver do zero a plataforma **Rede Conecta Voluntários** (Projeto Integrador de ADS, equipe de 8 pessoas trabalhando em paralelo com Git/GitHub).

**Regras obrigatórias de execução:**
1. Trabalhe **estritamente passo a passo**, uma etapa por vez. Nunca gere o projeto inteiro de uma só vez.
2. Ao final de cada etapa, pare, liste o que foi criado/testado e aguarde minha aprovação antes de avançar.
3. Escreva código limpo, modular e bem comentado, pensando que 8 pessoas com níveis diferentes de experiência vão dar manutenção via Pull Requests.
4. Priorize simplicidade e produtividade sem abrir mão de segurança e qualidade para o usuário final.
5. Nunca coloque senhas, tokens ou chaves diretamente no código (use sempre `.env.local` e mantenha um `.env.example` atualizado).

---

## 2. Contexto e Objetivo do Sistema
O projeto resolve o **"gargalo de comunicação no voluntariado local"** (o vácuo de informações entre ONGs e voluntários após a inscrição).
- **Foco imediato (Fase 1 / MVP):** Colocar no ar o núcleo funcional completo (Front-end + API + Banco de Dados + Autenticação/Segurança + Notificações por e-mail) baseado na modelagem já aprovada.
- **Visão futura (Fases 2 a 4):** A arquitetura deve nascer preparada para evoluir sem retrabalho para os 4 Épicos completos do sistema.

---

## 3. Stack Tecnológica Definida
- **Front-end & API (Full-stack):** Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui (PWA *mobile-first*, acessível e com Route Handlers/Server Actions no mesmo repositório).
- **Banco de Dados, Auth e Storage:** Supabase (PostgreSQL real para as tabelas relacionais, Supabase Auth para login/sessão segura, Row Level Security e Storage para futuros uploads de documentos e PDFs).
- **Validação de Dados:** Zod (validação estrita no servidor e nos formulários).
- **Notificações:** Resend (disparo de e-mails automáticos, com arquitetura pronta para plugar SMS/WhatsApp depois).
- **Deploy e Cron Jobs:** Vercel (deploy contínuo integrado ao GitHub + Vercel Cron ou Supabase `pg_cron` para rotinas agendadas).

---

## 4. Escopo da Fase 1 (MVP — O que vamos construir agora)

### 4.1 Regras de Negócio Obrigatórias
- **RN01 (Confirmação imediata):** Toda candidatura submetida dispara um aviso automático de recebimento para o voluntário.
- **RN02 (SLA de 7 dias úteis):** As ONGs têm até 7 dias úteis para alterar o status de uma candidatura; se o prazo vencer, o sistema gera alerta para a instituição (preparar rotina agendada/cron job).
- **RN03 (Bloqueio automático):** Quando o total de voluntários aprovados atingir `quantidade_vagas`, a vaga é bloqueada e marcada automaticamente como `"Preenchida"`.

### 4.2 Requisitos Funcionais e Não Funcionais
- **RF01:** Publicação de vagas parametrizadas (competências, horários, carga horária, quantidade).
- **RF02:** Painel (dashboard) da ONG para triagem de candidaturas (Aprovar, Rejeitar, Fila de Espera).
- **RF03:** Notificação automática ao voluntário (e-mail via Resend inicialmente, preparado para SMS) a cada mudança de status.
- **RNF01 (Usabilidade e Acessibilidade):** Fluxo de inscrição em até 3 cliques; suporte real a acessibilidade visual (botão de alto contraste, ajuste de fonte/zoom, HTML semântico e navegação por teclado).
- **RNF02 (Desempenho):** Interface *mobile-first* (PWA) leve para conexões móveis instáveis.
- **RNF03 (Segurança e LGPD):** Autenticação gerenciada pelo Supabase Auth, controle de acesso por perfil (RBAC + RLS no banco: Voluntário não acessa rotas/dados administrativos da ONG), validação no servidor e registro de aceite dos termos (LGPD com data e IP).

### 4.3 Modelo Lógico de Dados (Base Obrigatória da Fase 1)
Implementar via *migrations* SQL no Supabase (PostgreSQL) exatamente com estas 8 tabelas e restrições:

1. **ONG**: `id_ong` (PK, INT), `user_id` (UUID, FK -> `auth.users`, UNIQUE), `cnpj` (CHAR 14, UNIQUE), `nome` (VARCHAR 120), `email` (VARCHAR 150), `telefone` (VARCHAR 20), `endereco` (VARCHAR 200), `descricao` (TEXT), `aceite_lgpd_em` (TIMESTAMPTZ), `aceite_lgpd_ip` (VARCHAR 45).
2. **VAGA**: `id_vaga` (PK, INT), `titulo` (VARCHAR 120), `descricao` (TEXT), `quantidade_vagas` (INT, CHECK > 0), `carga_horaria` (VARCHAR 50), `horario` (VARCHAR 100), `data_publicacao` (DATE), `data_encerramento` (DATE, CHECK >= `data_publicacao`), `status_vaga` (VARCHAR 30), `ong_id_ong` (FK -> ONG).
3. **VOLUNTARIO**: `id_voluntario` (PK, INT), `user_id` (UUID, FK -> `auth.users`, UNIQUE), `cpf` (CHAR 11, UNIQUE), `nome` (VARCHAR 120), `email` (VARCHAR 150), `telefone` (VARCHAR 20), `data_nascimento` (DATE), `endereco` (VARCHAR 200), `data_cadastro` (DATE), `aceite_lgpd_em` (TIMESTAMPTZ), `aceite_lgpd_ip` (VARCHAR 45).
4. **STATUS**: `id_status` (PK, INT), `descricao` (VARCHAR 50 — ex: `Em análise`, `Aprovada`, `Rejeitada`, `Fila de espera`).
5. **CANDIDATURA**: `id_candidatura` (PK, INT), `data_inscricao` (TIMESTAMPTZ), `data_ultima_atualizacao` (TIMESTAMPTZ), `observacao` (TEXT), `voluntario_id_voluntario` (FK -> VOLUNTARIO), `vaga_id_vaga` (FK -> VAGA), `status_id_status` (FK -> STATUS).
6. **COMPETENCIA**: `id_competencia` (PK, INT), `nome` (VARCHAR 100), `descricao` (TEXT).
7. **VAGA_COMPETENCIA**: `vaga_id_vaga` (PK, FK -> VAGA), `competencia_id_competencia` (PK, FK -> COMPETENCIA).
8. **NOTIFICACAO**: `id_notificacao` (PK, INT), `mensagem` (TEXT), `data_envio` (TIMESTAMPTZ), `tipo` (VARCHAR 40), `status_envio` (VARCHAR 30), `candidatura_id_candidatura` (FK -> CANDIDATURA).

---

## 5. Visão Futura (Não codar na Fase 1 — apenas manter arquitetura extensível)
- **Épico 1 (Validação):** Bloqueio de menores de 16 anos, upload de termo assinado para 16–17 anos, validação de CNPJ via API da Receita Federal, upload de documentos da ONG (Estatuto, Ata, Comprovante) no Supabase Storage e aprovação pelo Coordenador com trilha de auditoria.
- **Épico 2 (Match Inteligente):** Score de afinidade (> 70% cruzando disponibilidade, área de interesse e CEP), fila de espera automatizada e controle de concorrência no banco contra *overbooking*.
- **Épico 3 (Execução e Certificação):** Check-in via QR Code dinâmico (30s) + validação por GPS (raio de 200m), lista manual de contingência, suspensão por 3 faltas injustificadas em 6 meses, avaliação cruzada (1–5 estrelas) e geração automática de certificado PDF com código de autenticidade.
- **Épico 4 (Gestão e Transparência):** Dashboards distintos (Diretor Executivo e Coordenador), exportação Excel/PDF e Landing Page pública com contadores de impacto e vagas anonimizadas (sem expor dados sensíveis da ONG antes do cadastro).

---

## 6. Ordem Obrigatória de Execução
Vamos seguir exatamente esta sequência:
- **Etapa 1 — Estrutura do Repositório e Setup Base:** Criar o projeto Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui, organizar as pastas (`src/app`, `src/components`, `src/lib`, `supabase/migrations`, `docs/`), configurar o cliente Supabase, `.gitignore`, `.env.example` e `README.md` com guia de contribuição Git (branches `main`, `develop`, `feature/...` e Pull Requests) para a equipe de 8 pessoas.
- **Etapa 2 — Banco de Dados (Supabase Migrations, RLS e Seeds):** Criar o SQL das 8 tabelas com todas as constraints (`PK`, `FK`, `UNIQUE`, `CHECK`), configurar políticas de Row Level Security (RLS) por perfil e criar um script de seed com dados de teste (status padrões, competências, 2 ONGs, vagas e voluntários).
- **Etapa 3 — Contrato de API, Auth e Regras de Negócio (MVP):** Documentar o contrato das rotas (`docs/api.md`), implementar cadastro/login com Supabase Auth + RBAC + aceite LGPD, CRUD de ONGs/Vagas/Voluntários com validação Zod, fluxo de Candidatura aplicando RN01, RN02 (rota de Cron Job) e RN03 (bloqueio automático de vaga preenchida) e disparo de e-mails via Resend.
- **Etapa 4 — Front-end Mobile-First e Acessível:** Construir as telas do Voluntário (catálogo leve, inscrição em até 3 cliques e acompanhamento de status) e da ONG (publicar vaga e painel de triagem com botões rápidos), incluindo toggle global de alto contraste, ajuste de tamanho de fonte e manifest PWA.
- **Etapa 5 — Testes, QA e Preparação para Deploy:** Criar testes para as regras de negócio críticas (RN01, RN02, RN03 e bloqueio de acesso indevido), validar responsividade/acessibilidade e deixar pronto o passo a passo de deploy na Vercel conectado ao Supabase e ao Resend.

---

## 7. Comando Inicial
Comece **APENAS pela Etapa 1**: apresente a estrutura de pastas proposta e os pacotes exatos que serão instalados, e aguarde minha confirmação antes de gerar os arquivos iniciais.
