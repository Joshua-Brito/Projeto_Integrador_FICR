import { z } from "zod";

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Remove qualquer caractere não numérico (máscaras de CPF, CNPJ, telefone).
 */
export function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

function isRepeatedDigits(digits: string): boolean {
  return /^(\d)\1+$/.test(digits);
}

/**
 * Valida e normaliza CPF para 11 dígitos numéricos (CHAR(11) no banco).
 */
export const cpfSchema = z
  .string()
  .trim()
  .transform(onlyDigits)
  .refine((val) => val.length === 11, {
    message: "CPF deve conter exatamente 11 dígitos numéricos.",
  })
  .refine((val) => !isRepeatedDigits(val), {
    message: "CPF inválido.",
  });

/**
 * Valida e normaliza CNPJ para 14 dígitos numéricos (CHAR(14) no banco).
 */
export const cnpjSchema = z
  .string()
  .trim()
  .transform(onlyDigits)
  .refine((val) => val.length === 14, {
    message: "CNPJ deve conter exatamente 14 dígitos numéricos.",
  })
  .refine((val) => !isRepeatedDigits(val), {
    message: "CNPJ inválido.",
  });

/**
 * Valida datas no formato YYYY-MM-DD (compatível com tipo DATE do PostgreSQL).
 */
export const isoDateSchema = z
  .string()
  .trim()
  .regex(ISO_DATE_REGEX, "Data deve estar no formato YYYY-MM-DD.")
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
  }, "Data inválida.");

/**
 * Converte e valida parâmetros numéricos positivos vindos da URL (ex.: /api/vagas/[id]).
 */
export const positiveIdParamSchema = z.coerce
  .number()
  .int("ID deve ser um número inteiro.")
  .positive("ID deve ser maior que zero.");

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}
