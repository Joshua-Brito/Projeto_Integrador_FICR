# Banco de Dados (Supabase / PostgreSQL)

Esta pasta contém o versionamento SQL oficial da **Fase 1 (MVP)** da plataforma **Rede Conecta Voluntários**.

## Arquivos

1. `migrations/20260401000001_initial_schema.sql` — Criação das 8 tabelas obrigatórias (`ong`, `vaga`, `voluntario`, `status`, `candidatura`, `competencia`, `vaga_competencia`, `notificacao`), constraints (`PK`, `FK`, `UNIQUE`, `CHECK`), índices e trigger de `data_ultima_atualizacao`.
2. `migrations/20260401000002_rls_policies.sql` — Ativação de Row Level Security (RLS) em todas as 8 tabelas, funções auxiliares sem recursão e políticas por perfil (`Voluntário` vs. `ONG`).
3. `seed.sql` — Dados de domínio obrigatórios (`status` e `competencia`) e dados fictícios para testes locais/homologação (2 ONGs, 4 vagas, 2 voluntários, candidaturas e notificações).

## Como Aplicar no Supabase

### Opção A — Painel Web do Supabase (SQL Editor)
Execute os arquivos na seguinte ordem:
1. `supabase/migrations/20260401000001_initial_schema.sql`
2. `supabase/migrations/20260401000002_rls_policies.sql`
3. *(Apenas em desenvolvimento/testes)* `supabase/seed.sql`

### Opção B — Supabase CLI (Local ou Remoto)
```bash
# Ambiente local com Docker (aplica migrations + seed automaticamente)
supabase db reset

# Enviar apenas as migrations para o projeto vinculado na nuvem
supabase db push
```
