/**
 * Tipos compartilhados de domínio e banco de dados da plataforma
 * Rede Conecta Voluntários (espelhando as 8 tabelas do PostgreSQL/Supabase).
 */

export type UserRole = "voluntario" | "ong";

export type StatusVaga = "Aberta" | "Preenchida" | "Encerrada";

export type StatusCandidatura =
  | "Em análise"
  | "Aprovada"
  | "Rejeitada"
  | "Fila de espera";

export type StatusEnvioNotificacao = "Pendente" | "Enviada" | "Falha";

export type TipoNotificacao = "email" | "sms" | "alerta_sla";

export interface Ong {
  id_ong: number;
  user_id: string;
  cnpj: string;
  nome: string;
  email: string;
  telefone: string | null;
  endereco: string | null;
  descricao: string | null;
  aceite_lgpd_em: string;
  aceite_lgpd_ip: string;
}

/**
 * Resumo público e seguro da ONG exibido no catálogo de vagas.
 * Nunca expõe dados sensíveis como CNPJ, IP de aceite LGPD ou user_id.
 */
export interface OngResumoPublico {
  id_ong: number;
  nome: string;
  descricao: string | null;
  endereco: string | null;
}

export interface Voluntario {
  id_voluntario: number;
  user_id: string;
  cpf: string;
  nome: string;
  email: string;
  telefone: string | null;
  data_nascimento: string;
  endereco: string | null;
  data_cadastro: string;
  aceite_lgpd_em: string;
  aceite_lgpd_ip: string;
}

export interface StatusRegistro {
  id_status: number;
  descricao: StatusCandidatura;
}

export interface Competencia {
  id_competencia: number;
  nome: string;
  descricao: string | null;
}

export interface Vaga {
  id_vaga: number;
  titulo: string;
  descricao: string;
  quantidade_vagas: number;
  carga_horaria: string;
  horario: string;
  data_publicacao: string;
  data_encerramento: string;
  status_vaga: StatusVaga;
  ong_id_ong: number;
}

export interface VagaDetalhada extends Vaga {
  ong?: OngResumoPublico | null;
  competencias: Competencia[];
  vagas_preenchidas?: number;
}

export interface VagaCompetencia {
  vaga_id_vaga: number;
  competencia_id_competencia: number;
}

export interface Candidatura {
  id_candidatura: number;
  data_inscricao: string;
  data_ultima_atualizacao: string;
  observacao: string | null;
  voluntario_id_voluntario: number;
  vaga_id_vaga: number;
  status_id_status: number;
}

export interface Notificacao {
  id_notificacao: number;
  mensagem: string;
  data_envio: string;
  tipo: TipoNotificacao;
  status_envio: StatusEnvioNotificacao;
  candidatura_id_candidatura: number;
}

export interface ApiErrorResponse {
  error: string;
  details?: unknown;
}
