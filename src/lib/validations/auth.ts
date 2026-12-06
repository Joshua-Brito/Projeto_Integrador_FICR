import { z } from "zod";
import {
  cnpjSchema,
  cpfSchema,
  isoDateSchema,
  todayIsoDate,
} from "@/lib/validations/common";

const baseAuthFields = {
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Informe um e-mail válido.")
    .max(150, "E-mail deve ter no máximo 150 caracteres."),
  password: z
    .string()
    .min(8, "A senha deve ter pelo menos 8 caracteres.")
    .max(72, "A senha deve ter no máximo 72 caracteres."),
  nome: z
    .string()
    .trim()
    .min(2, "Nome deve ter pelo menos 2 caracteres.")
    .max(120, "Nome deve ter no máximo 120 caracteres."),
  telefone: z
    .string()
    .trim()
    .max(20, "Telefone deve ter no máximo 20 caracteres.")
    .optional()
    .nullable(),
  endereco: z
    .string()
    .trim()
    .max(200, "Endereço deve ter no máximo 200 caracteres.")
    .optional()
    .nullable(),
  aceite_lgpd: z.literal(true, {
    error: "É obrigatório aceitar os termos de privacidade e LGPD para se cadastrar.",
  }),
};

export const registerVoluntarioSchema = z.object({
  tipo: z.literal("voluntario"),
  ...baseAuthFields,
  cpf: cpfSchema,
  data_nascimento: isoDateSchema.refine(
    (date) => date <= todayIsoDate(),
    "Data de nascimento não pode estar no futuro."
  ),
});

export const registerOngSchema = z.object({
  tipo: z.literal("ong"),
  ...baseAuthFields,
  cnpj: cnpjSchema,
  descricao: z
    .string()
    .trim()
    .max(2000, "Descrição deve ter no máximo 2000 caracteres.")
    .optional()
    .nullable(),
});

export const registerSchema = z.discriminatedUnion("tipo", [
  registerVoluntarioSchema,
  registerOngSchema,
]);

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Informe um e-mail válido."),
  password: z.string().min(1, "Informe sua senha."),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
