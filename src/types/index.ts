/**
 * Tipos compartilhados de domínio da plataforma Rede Conecta Voluntários.
 *
 * Na Etapa 2 e Etapa 3, os tipos gerados/espelhados do esquema SQL do Supabase
 * (ONG, VAGA, VOLUNTARIO, STATUS, CANDIDATURA, COMPETENCIA, VAGA_COMPETENCIA, NOTIFICACAO)
 * serão organizados aqui para uso consistente entre API e Front-end.
 */

export type UserRole = "voluntario" | "ong";

export type StatusVaga = "Aberta" | "Preenchida" | "Encerrada";

export type StatusCandidatura =
  | "Em análise"
  | "Aprovada"
  | "Rejeitada"
  | "Fila de espera";
