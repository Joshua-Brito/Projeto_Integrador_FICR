import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";

/**
 * Erro HTTP controlado para padronizar respostas de erro nos Route Handlers.
 */
export class HttpError extends Error {
  readonly status: number;
  readonly details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.details = details;
  }
}

/**
 * Extrai o endereço IP do cliente a partir dos headers HTTP (Vercel / proxies)
 * para registro obrigatório de consentimento LGPD (RNF03).
 */
export function getClientIp(request: NextRequest): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) {
      return firstIp.slice(0, 45);
    }
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp.slice(0, 45);
  }

  return "127.0.0.1";
}

/**
 * Faz o parse seguro do corpo JSON de uma requisição, lançando 400 se malformado.
 */
export async function parseJsonBody(request: NextRequest): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, "Corpo da requisição deve ser um JSON válido.");
  }
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function jsonError(message: string, status: number, details?: unknown) {
  return NextResponse.json(
    details !== undefined ? { error: message, details } : { error: message },
    { status }
  );
}

interface PostgresLikeError {
  code?: string;
  message?: string;
  details?: string;
}

function isPostgresLikeError(error: unknown): error is PostgresLikeError {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as PostgresLikeError).code === "string"
  );
}

/**
 * Centraliza o tratamento de erros nos Route Handlers, traduzindo erros do Zod,
 * erros HTTP controlados e códigos comuns do PostgreSQL/Supabase.
 */
export function handleRouteError(error: unknown) {
  if (error instanceof HttpError) {
    return jsonError(error.message, error.status, error.details);
  }

  if (error instanceof ZodError) {
    const issues = error.issues.map((issue) => ({
      campo: issue.path.join(".") || "body",
      mensagem: issue.message,
    }));
    return jsonError("Dados inválidos na requisição.", 400, issues);
  }

  if (isPostgresLikeError(error)) {
    // Violação de unicidade (CPF, CNPJ, e-mail, candidatura duplicada)
    if (error.code === "23505") {
      return jsonError(
        "Registro duplicado: já existe um cadastro com os dados informados.",
        409
      );
    }

    // Violação de chave estrangeira
    if (error.code === "23503") {
      return jsonError(
        "Referência inválida: o recurso relacionado não foi encontrado.",
        400
      );
    }

    // Violação de CHECK constraint
    if (error.code === "23514") {
      return jsonError(
        "Os valores informados violam uma regra de integridade do banco de dados.",
        400
      );
    }

    // Bloqueio por RLS / permissão insuficiente
    if (error.code === "42501") {
      return jsonError(
        "Acesso negado para executar esta operação.",
        403
      );
    }
  }

  console.error("[API ERROR]", error);
  return jsonError("Erro interno inesperado ao processar a solicitação.", 500);
}
