-- ============================================================================
-- SEED DE DESENVOLVIMENTO / TESTES — Rede Conecta Voluntários
-- ============================================================================
-- Script idempotente (seguro para reexecução): popula os dados de domínio
-- obrigatórios (STATUS e COMPETENCIA) e massa fictícia de teste (2 ONGs,
-- 4 vagas, 2 voluntários, candidaturas e notificações).
--
-- ATENÇÃO:
-- - Execute APENAS em ambiente de desenvolvimento/testes (nunca em produção).
-- - As credenciais fictícias abaixo existem apenas para testes locais:
--     ONG 1:        contato@maossolidarias.org.br   / Teste@123
--     ONG 2:        contato@educarrecife.org.br     / Teste@123
--     Voluntário 1: ana.silva@exemplo.com           / Teste@123
--     Voluntário 2: carlos.souza@exemplo.com        / Teste@123
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. STATUS PADRÕES DAS CANDIDATURAS (Obrigatórios)
-- ============================================================================
INSERT INTO public.status (id_status, descricao)
VALUES
  (1, 'Em análise'),
  (2, 'Aprovada'),
  (3, 'Rejeitada'),
  (4, 'Fila de espera')
ON CONFLICT (descricao) DO NOTHING;

-- ============================================================================
-- 2. CATÁLOGO INICIAL DE COMPETÊNCIAS
-- ============================================================================
INSERT INTO public.competencia (id_competencia, nome, descricao)
VALUES
  (1, 'Primeiros Socorros', 'Noções básicas de atendimento emergencial e suporte inicial em eventos.'),
  (2, 'Ensino e Reforço Escolar', 'Apoio pedagógico em português, matemática e alfabetização.'),
  (3, 'Logística e Organização', 'Triagem de doações, montagem de kits e organização de espaços.'),
  (4, 'Comunicação e Redes Sociais', 'Produção de conteúdo, fotografia e divulgação de ações sociais.'),
  (5, 'Atendimento ao Público', 'Acolhimento, recepção e orientação de beneficiários e famílias.'),
  (6, 'Informática Básica', 'Inclusão digital, digitação, planilhas e suporte a computadores.'),
  (7, 'Culinária Comunitária', 'Preparo higiênico de refeições e distribuição em cozinhas solidárias.'),
  (8, 'Apoio Psicológico e Escuta', 'Escuta qualificada e acolhimento humanizado (ou estudantes da área).')
ON CONFLICT (nome) DO NOTHING;

-- ============================================================================
-- 3. USUÁRIOS FICTÍCIOS NO SUPABASE AUTH (Para satisfazer FK -> auth.users)
-- ============================================================================
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  email_change,
  email_change_token_new,
  recovery_token
)
VALUES
  (
    '00000000-0000-0000-0000-000000000000',
    '11111111-1111-4111-8111-111111111111',
    'authenticated',
    'authenticated',
    'contato@maossolidarias.org.br',
    extensions.crypt('Teste@123', extensions.gen_salt('bf')),
    NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"role":"ong","nome":"Instituto Mãos Solidárias"}'::jsonb,
    NOW(),
    NOW(),
    '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '22222222-2222-4222-8222-222222222222',
    'authenticated',
    'authenticated',
    'contato@educarrecife.org.br',
    extensions.crypt('Teste@123', extensions.gen_salt('bf')),
    NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"role":"ong","nome":"Associação Educar Recife"}'::jsonb,
    NOW(),
    NOW(),
    '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '33333333-3333-4333-8333-333333333333',
    'authenticated',
    'authenticated',
    'ana.silva@exemplo.com',
    extensions.crypt('Teste@123', extensions.gen_salt('bf')),
    NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"role":"voluntario","nome":"Ana Beatriz Silva"}'::jsonb,
    NOW(),
    NOW(),
    '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '44444444-4444-4444-8444-444444444444',
    'authenticated',
    'authenticated',
    'carlos.souza@exemplo.com',
    extensions.crypt('Teste@123', extensions.gen_salt('bf')),
    NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"role":"voluntario","nome":"Carlos Eduardo Souza"}'::jsonb,
    NOW(),
    NOW(),
    '', '', '', ''
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO auth.identities (
  id,
  user_id,
  provider_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at
)
VALUES
  (
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111111',
    '{"sub":"11111111-1111-4111-8111-111111111111","email":"contato@maossolidarias.org.br"}'::jsonb,
    'email',
    NOW(), NOW(), NOW()
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    '22222222-2222-4222-8222-222222222222',
    '22222222-2222-4222-8222-222222222222',
    '{"sub":"22222222-2222-4222-8222-222222222222","email":"contato@educarrecife.org.br"}'::jsonb,
    'email',
    NOW(), NOW(), NOW()
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    '33333333-3333-4333-8333-333333333333',
    '33333333-3333-4333-8333-333333333333',
    '{"sub":"33333333-3333-4333-8333-333333333333","email":"ana.silva@exemplo.com"}'::jsonb,
    'email',
    NOW(), NOW(), NOW()
  ),
  (
    '44444444-4444-4444-8444-444444444444',
    '44444444-4444-4444-8444-444444444444',
    '44444444-4444-4444-8444-444444444444',
    '{"sub":"44444444-4444-4444-8444-444444444444","email":"carlos.souza@exemplo.com"}'::jsonb,
    'email',
    NOW(), NOW(), NOW()
  )
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 4. ONGS FICTÍCIAS (2 Instituições)
-- ============================================================================
INSERT INTO public.ong (
  id_ong,
  user_id,
  cnpj,
  nome,
  email,
  telefone,
  endereco,
  descricao,
  aceite_lgpd_em,
  aceite_lgpd_ip
)
VALUES
  (
    1,
    '11111111-1111-4111-8111-111111111111',
    '11222333000181',
    'Instituto Mãos Solidárias',
    'contato@maossolidarias.org.br',
    '(81) 99100-1001',
    'Rua da Aurora, 450 — Boa Vista, Recife/PE',
    'Organização voltada à segurança alimentar, distribuição de cestas básicas e cozinha comunitária na Região Metropolitana do Recife.',
    NOW(),
    '127.0.0.1'
  ),
  (
    2,
    '22222222-2222-4222-8222-222222222222',
    '44555666000192',
    'Associação Educar Recife',
    'contato@educarrecife.org.br',
    '(81) 99200-2002',
    'Av. Conde da Boa Vista, 980 — Soledade, Recife/PE',
    'Projeto social dedicado ao reforço escolar, inclusão digital e oficinas culturais para crianças e adolescentes.',
    NOW(),
    '127.0.0.1'
  )
ON CONFLICT (cnpj) DO NOTHING;

-- ============================================================================
-- 5. VAGAS FICTÍCIAS (4 Vagas: 3 Abertas e 1 Preenchida para testes)
-- ============================================================================
INSERT INTO public.vaga (
  id_vaga,
  titulo,
  descricao,
  quantidade_vagas,
  carga_horaria,
  horario,
  data_publicacao,
  data_encerramento,
  status_vaga,
  ong_id_ong
)
VALUES
  (
    1,
    'Apoio na Cozinha Comunitária',
    'Auxílio no preparo e organização de marmitas solidárias distribuídas aos sábados pela manhã.',
    5,
    '4h/semana',
    'Sábados, das 07h30 às 11h30',
    CURRENT_DATE - 5,
    CURRENT_DATE + 30,
    'Aberta',
    1
  ),
  (
    2,
    'Triagem e Montagem de Cestas Básicas',
    'Recebimento de doações, conferência de validade e montagem de kits para famílias cadastradas.',
    3,
    '6h/semana',
    'Terças e Quintas, das 14h às 17h',
    CURRENT_DATE - 14,
    CURRENT_DATE + 20,
    'Aberta',
    1
  ),
  (
    3,
    'Monitor de Reforço Escolar (Matemática e Português)',
    'Acompanhamento de estudantes do Ensino Fundamental II nas tarefas escolares e preparação para provas.',
    4,
    '4h/semana',
    'Quartas e Sextas, das 15h às 17h',
    CURRENT_DATE - 3,
    CURRENT_DATE + 45,
    'Aberta',
    2
  ),
  (
    4,
    'Oficina de Informática Básica para Jovens',
    'Apoio prático na introdução a editores de texto, navegação segura e criação de currículos.',
    1,
    '3h/semana',
    'Sábados, das 14h às 17h',
    CURRENT_DATE - 10,
    CURRENT_DATE + 15,
    'Preenchida',
    2
  )
ON CONFLICT (id_vaga) DO NOTHING;

-- ============================================================================
-- 6. COMPETÊNCIAS DAS VAGAS (VAGA_COMPETENCIA)
-- ============================================================================
INSERT INTO public.vaga_competencia (vaga_id_vaga, competencia_id_competencia)
VALUES
  (1, 7), -- Cozinha Comunitária -> Culinária Comunitária
  (1, 5), -- Cozinha Comunitária -> Atendimento ao Público
  (2, 3), -- Triagem de Cestas -> Logística e Organização
  (2, 5), -- Triagem de Cestas -> Atendimento ao Público
  (3, 2), -- Reforço Escolar -> Ensino e Reforço Escolar
  (3, 8), -- Reforço Escolar -> Apoio Psicológico e Escuta
  (4, 6), -- Informática Básica -> Informática Básica
  (4, 4)  -- Informática Básica -> Comunicação e Redes Sociais
ON CONFLICT (vaga_id_vaga, competencia_id_competencia) DO NOTHING;

-- ============================================================================
-- 7. VOLUNTÁRIOS FICTÍCIOS (2 Voluntários)
-- ============================================================================
INSERT INTO public.voluntario (
  id_voluntario,
  user_id,
  cpf,
  nome,
  email,
  telefone,
  data_nascimento,
  endereco,
  data_cadastro,
  aceite_lgpd_em,
  aceite_lgpd_ip
)
VALUES
  (
    1,
    '33333333-3333-4333-8333-333333333333',
    '12345678901',
    'Ana Beatriz Silva',
    'ana.silva@exemplo.com',
    '(81) 98811-2233',
    DATE '1999-05-14',
    'Rua do Espinheiro, 210 — Espinheiro, Recife/PE',
    CURRENT_DATE - 15,
    NOW(),
    '127.0.0.1'
  ),
  (
    2,
    '44444444-4444-4444-8444-444444444444',
    '98765432100',
    'Carlos Eduardo Souza',
    'carlos.souza@exemplo.com',
    '(81) 98844-5566',
    DATE '1996-11-22',
    'Rua Setúbal, 720 — Boa Viagem, Recife/PE',
    CURRENT_DATE - 12,
    NOW(),
    '127.0.0.1'
  )
ON CONFLICT (cpf) DO NOTHING;

-- ============================================================================
-- 8. CANDIDATURAS DE TESTE
-- Inclui cenário de SLA vencido (> 7 dias úteis em 'Em análise') para validar RN02
-- e vaga preenchida (id_vaga = 4 com 1/1 aprovado) para demonstrar RN03.
-- ============================================================================
INSERT INTO public.candidatura (
  id_candidatura,
  data_inscricao,
  data_ultima_atualizacao,
  observacao,
  voluntario_id_voluntario,
  vaga_id_vaga,
  status_id_status
)
VALUES
  (
    1,
    NOW() - INTERVAL '2 days',
    NOW() - INTERVAL '2 days',
    'Tenho disponibilidade total aos sábados pela manhã.',
    1, -- Ana Beatriz
    1, -- Apoio na Cozinha Comunitária (ONG 1)
    1  -- Em análise
  ),
  (
    2,
    NOW() - INTERVAL '12 days',
    NOW() - INTERVAL '12 days',
    'Candidatura antiga proposital para testar o alerta de SLA de 7 dias úteis (RN02).',
    2, -- Carlos Eduardo
    2, -- Triagem e Montagem de Cestas (ONG 1)
    1  -- Em análise (SLA vencido)
  ),
  (
    3,
    NOW() - INTERVAL '8 days',
    NOW() - INTERVAL '7 days',
    'Aprovada para conduzir a oficina de sábado.',
    1, -- Ana Beatriz
    4, -- Oficina de Informática Básica (ONG 2, quantidade_vagas = 1 -> Preenchida)
    2  -- Aprovada
  ),
  (
    4,
    NOW() - INTERVAL '1 day',
    NOW() - INTERVAL '1 day',
    'Interessado em ajudar com matemática básica.',
    2, -- Carlos Eduardo
    3, -- Monitor de Reforço Escolar (ONG 2)
    4  -- Fila de espera
  )
ON CONFLICT (voluntario_id_voluntario, vaga_id_vaga) DO NOTHING;

-- ============================================================================
-- 9. NOTIFICAÇÕES INICIAIS DE EXEMPLO
-- ============================================================================
INSERT INTO public.notificacao (
  id_notificacao,
  mensagem,
  data_envio,
  tipo,
  status_envio,
  candidatura_id_candidatura
)
VALUES
  (
    1,
    'Recebemos sua candidatura para a vaga "Apoio na Cozinha Comunitária". A ONG tem até 7 dias úteis para responder.',
    NOW() - INTERVAL '2 days',
    'email',
    'Enviada',
    1
  ),
  (
    2,
    'Parabéns! Sua candidatura para a vaga "Oficina de Informática Básica para Jovens" foi Aprovada.',
    NOW() - INTERVAL '7 days',
    'email',
    'Enviada',
    3
  )
ON CONFLICT (id_notificacao) DO NOTHING;

-- ============================================================================
-- 10. SINCRONIZAÇÃO DAS SEQUENCES IDENTITY
-- Garante que novos INSERTs sem ID explícito continuem a partir do maior ID.
-- ============================================================================
SELECT setval(pg_get_serial_sequence('public.ong', 'id_ong'), COALESCE((SELECT MAX(id_ong) FROM public.ong), 1), true);
SELECT setval(pg_get_serial_sequence('public.vaga', 'id_vaga'), COALESCE((SELECT MAX(id_vaga) FROM public.vaga), 1), true);
SELECT setval(pg_get_serial_sequence('public.voluntario', 'id_voluntario'), COALESCE((SELECT MAX(id_voluntario) FROM public.voluntario), 1), true);
SELECT setval(pg_get_serial_sequence('public.status', 'id_status'), COALESCE((SELECT MAX(id_status) FROM public.status), 1), true);
SELECT setval(pg_get_serial_sequence('public.candidatura', 'id_candidatura'), COALESCE((SELECT MAX(id_candidatura) FROM public.candidatura), 1), true);
SELECT setval(pg_get_serial_sequence('public.competencia', 'id_competencia'), COALESCE((SELECT MAX(id_competencia) FROM public.competencia), 1), true);
SELECT setval(pg_get_serial_sequence('public.notificacao', 'id_notificacao'), COALESCE((SELECT MAX(id_notificacao) FROM public.notificacao), 1), true);

COMMIT;
