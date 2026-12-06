-- ============================================================================
-- MIGRATION 0002: Row Level Security (RLS) e Controle de Acesso por Perfil
-- Plataforma: Rede Conecta Voluntários — Projeto Integrador FICR (ADS)
-- Referência: docs/BRIEFING.md (RNF03 — Segurança e LGPD)
-- ============================================================================
-- Regras gerais de acesso:
-- 1. Voluntário só visualiza/edita seus próprios dados e suas próprias candidaturas.
-- 2. ONG só visualiza/gerencia seu próprio perfil, suas próprias vagas, as
--    candidaturas recebidas nessas vagas e os dados dos candidatos dessas vagas.
-- 3. Um mesmo usuário do Supabase Auth não pode acumular perfil de ONG e Voluntário.
-- 4. Tabelas de domínio (`status` e `competencia`) são somente leitura no client.
-- 5. Inserções/alterações em `notificacao` ocorrem exclusivamente no backend (service_role).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- ATIVAÇÃO DO RLS NAS 8 TABELAS
-- ----------------------------------------------------------------------------
ALTER TABLE public.ong ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vaga ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voluntario ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidatura ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competencia ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vaga_competencia ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notificacao ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- FUNÇÕES AUXILIARES (SECURITY DEFINER)
-- Centralizam verificações de posse/vínculo sem causar recursão circular de RLS
-- entre tabelas relacionadas (ex.: vaga <-> candidatura <-> voluntario).
-- ============================================================================

CREATE OR REPLACE FUNCTION public.current_ong_id()
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id_ong
  FROM public.ong
  WHERE user_id = auth.uid()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_voluntario_id()
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id_voluntario
  FROM public.voluntario
  WHERE user_id = auth.uid()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_vaga_of_current_ong(p_id_vaga INTEGER)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.vaga v
    WHERE v.id_vaga = p_id_vaga
      AND v.ong_id_ong = public.current_ong_id()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_voluntario_applied_to_vaga(p_id_vaga INTEGER)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.candidatura c
    WHERE c.vaga_id_vaga = p_id_vaga
      AND c.voluntario_id_voluntario = public.current_voluntario_id()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_voluntario_candidate_of_current_ong(p_id_voluntario INTEGER)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.candidatura c
    INNER JOIN public.vaga v ON v.id_vaga = c.vaga_id_vaga
    WHERE c.voluntario_id_voluntario = p_id_voluntario
      AND v.ong_id_ong = public.current_ong_id()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_vaga_open(p_id_vaga INTEGER)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.vaga v
    WHERE v.id_vaga = p_id_vaga
      AND v.status_vaga = 'Aberta'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_initial_candidatura_status(p_id_status INTEGER)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.status s
    WHERE s.id_status = p_id_status
      AND s.descricao = 'Em análise'
  );
$$;

CREATE OR REPLACE FUNCTION public.can_view_vaga(p_id_vaga INTEGER)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.vaga v
    WHERE v.id_vaga = p_id_vaga
      AND (
        v.status_vaga = 'Aberta'
        OR v.ong_id_ong = public.current_ong_id()
        OR public.is_voluntario_applied_to_vaga(v.id_vaga)
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.can_access_candidatura(p_id_candidatura INTEGER)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.candidatura c
    INNER JOIN public.vaga v ON v.id_vaga = c.vaga_id_vaga
    WHERE c.id_candidatura = p_id_candidatura
      AND (
        c.voluntario_id_voluntario = public.current_voluntario_id()
        OR v.ong_id_ong = public.current_ong_id()
      )
  );
$$;

-- Permissões explícitas de execução para os papéis do Supabase
REVOKE ALL ON FUNCTION public.current_ong_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.current_voluntario_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_vaga_of_current_ong(INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_voluntario_applied_to_vaga(INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_voluntario_candidate_of_current_ong(INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_vaga_open(INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_initial_candidatura_status(INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_view_vaga(INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_access_candidatura(INTEGER) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.current_ong_id() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.current_voluntario_id() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_vaga_of_current_ong(INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_voluntario_applied_to_vaga(INTEGER) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_voluntario_candidate_of_current_ong(INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_vaga_open(INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_initial_candidatura_status(INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_view_vaga(INTEGER) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_candidatura(INTEGER) TO authenticated;

-- ============================================================================
-- 1. POLÍTICAS DA TABELA `ong`
-- Protege dados cadastrais/LGPD (CNPJ, IP, contato): apenas a própria ONG acessa.
-- Dados públicos resumidos (ex.: nome da ONG no catálogo) serão expostos de
-- forma controlada pela API do servidor na Etapa 3.
-- ============================================================================
CREATE POLICY "ong_select_propria"
  ON public.ong
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "ong_insert_propria"
  ON public.ong
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND public.current_voluntario_id() IS NULL
  );

CREATE POLICY "ong_update_propria"
  ON public.ong
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "ong_delete_propria"
  ON public.ong
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- ============================================================================
-- 2. POLÍTICAS DA TABELA `voluntario`
-- Voluntário vê/edita apenas seus próprios dados.
-- ONG só visualiza voluntários que se candidataram às SUAS vagas (triagem RF02).
-- ============================================================================
CREATE POLICY "voluntario_select_proprio_ou_ong_triagem"
  ON public.voluntario
  FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_voluntario_candidate_of_current_ong(id_voluntario)
  );

CREATE POLICY "voluntario_insert_proprio"
  ON public.voluntario
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND public.current_ong_id() IS NULL
  );

CREATE POLICY "voluntario_update_proprio"
  ON public.voluntario
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "voluntario_delete_proprio"
  ON public.voluntario
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- ============================================================================
-- 3. POLÍTICAS DA TABELA `vaga`
-- Catálogo público lê apenas vagas 'Aberta'.
-- ONG vê e gerencia todas as suas próprias vagas (Aberta, Preenchida, Encerrada).
-- Voluntário também continua vendo vagas nas quais já se inscreveu.
-- ============================================================================
CREATE POLICY "vaga_select_abertas_ou_relacionadas"
  ON public.vaga
  FOR SELECT
  TO anon, authenticated
  USING (
    status_vaga = 'Aberta'
    OR ong_id_ong = public.current_ong_id()
    OR public.is_voluntario_applied_to_vaga(id_vaga)
  );

CREATE POLICY "vaga_insert_somente_ong_proprietaria"
  ON public.vaga
  FOR INSERT
  TO authenticated
  WITH CHECK (ong_id_ong = public.current_ong_id());

CREATE POLICY "vaga_update_somente_ong_proprietaria"
  ON public.vaga
  FOR UPDATE
  TO authenticated
  USING (ong_id_ong = public.current_ong_id())
  WITH CHECK (ong_id_ong = public.current_ong_id());

CREATE POLICY "vaga_delete_somente_ong_proprietaria"
  ON public.vaga
  FOR DELETE
  TO authenticated
  USING (ong_id_ong = public.current_ong_id());

-- ============================================================================
-- 4. POLÍTICAS DA TABELA `status` (somente leitura no client)
-- ============================================================================
CREATE POLICY "status_select_publico"
  ON public.status
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- ============================================================================
-- 5. POLÍTICAS DA TABELA `competencia` (somente leitura no client)
-- ============================================================================
CREATE POLICY "competencia_select_publico"
  ON public.competencia
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- ============================================================================
-- 6. POLÍTICAS DA TABELA `vaga_competencia`
-- Leitura acompanha a visibilidade da vaga; escrita somente pela ONG dona da vaga.
-- ============================================================================
CREATE POLICY "vaga_competencia_select_visiveis"
  ON public.vaga_competencia
  FOR SELECT
  TO anon, authenticated
  USING (public.can_view_vaga(vaga_id_vaga));

CREATE POLICY "vaga_competencia_insert_ong_proprietaria"
  ON public.vaga_competencia
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_vaga_of_current_ong(vaga_id_vaga));

CREATE POLICY "vaga_competencia_delete_ong_proprietaria"
  ON public.vaga_competencia
  FOR DELETE
  TO authenticated
  USING (public.is_vaga_of_current_ong(vaga_id_vaga));

-- ============================================================================
-- 7. POLÍTICAS DA TABELA `candidatura`
-- Voluntário: lê apenas as próprias, cria apenas em vaga 'Aberta' com status
-- inicial 'Em análise', e pode cancelar (excluir) a própria inscrição.
-- ONG: lê e atualiza (triagem RF02) apenas candidaturas das SUAS vagas.
-- ============================================================================
CREATE POLICY "candidatura_select_voluntario_ou_ong_dona"
  ON public.candidatura
  FOR SELECT
  TO authenticated
  USING (
    voluntario_id_voluntario = public.current_voluntario_id()
    OR public.is_vaga_of_current_ong(vaga_id_vaga)
  );

CREATE POLICY "candidatura_insert_somente_voluntario"
  ON public.candidatura
  FOR INSERT
  TO authenticated
  WITH CHECK (
    voluntario_id_voluntario = public.current_voluntario_id()
    AND public.is_vaga_open(vaga_id_vaga)
    AND public.is_initial_candidatura_status(status_id_status)
  );

CREATE POLICY "candidatura_update_somente_ong_dona"
  ON public.candidatura
  FOR UPDATE
  TO authenticated
  USING (public.is_vaga_of_current_ong(vaga_id_vaga))
  WITH CHECK (public.is_vaga_of_current_ong(vaga_id_vaga));

CREATE POLICY "candidatura_delete_somente_voluntario_proprio"
  ON public.candidatura
  FOR DELETE
  TO authenticated
  USING (voluntario_id_voluntario = public.current_voluntario_id());

-- ============================================================================
-- 8. POLÍTICAS DA TABELA `notificacao`
-- Voluntário e ONG proprietária da vaga podem consultar o histórico de avisos.
-- Escrita (INSERT/UPDATE/DELETE) restrita ao backend (service_role).
-- ============================================================================
CREATE POLICY "notificacao_select_envolvidos"
  ON public.notificacao
  FOR SELECT
  TO authenticated
  USING (public.can_access_candidatura(candidatura_id_candidatura));
