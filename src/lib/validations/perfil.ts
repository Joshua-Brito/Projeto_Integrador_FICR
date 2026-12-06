import { z } from "zod";
import { isoDateSchema, todayIsoDate } from "@/lib/validations/common";

export const updateOngSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(2, "Nome deve ter pelo menos 2 caracteres.")
    .max(120, "Nome deve ter no máximo 120 caracteres.")
    .optional(),
  telefone: z
    .string()
    .trim()
    .max(20, "Telefone deve ter no máximo 20 caracteres.")
    .nullable()
    .optional(),
  endereco: z
    .string()
    .trim()
    .max(200, "Endereço deve ter no máximo 200 caracteres.")
    .nullable()
    .optional(),
  descricao: z
    .string()
    .trim()
    .max(2000, "Descrição deve ter no máximo 2000 caracteres.")
    .nullable()
    .optional(),
});

export const updateVoluntarioSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(2, "Nome deve ter pelo menos 2 caracteres.")
    .max(120, "Nome deve ter no máximo 120 caracteres.")
    .optional(),
  telefone: z
    .string()
    .trim()
    .max(20, "Telefone deve ter no máximo 20 caracteres.")
    .nullable()
    .optional(),
  endereco: z
    .string()
    .trim()
    .max(200, "Endereço deve ter no máximo 200 caracteres.")
    .nullable()
    .optional(),
  data_nascimento: isoDateSchema
    .refine(
      (date) => date <= todayIsoDate(),
      "Data de nascimento não pode estar no futuro."
    )
    .optional(),
});

export type UpdateOngInput = z.infer<typeof updateOngSchema>;
export type UpdateVoluntarioInput = z.infer<typeof updateVoluntarioSchema>;
