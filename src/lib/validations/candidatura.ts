import { z } from "zod";

export const statusCandidaturaEnum = z.enum([
  "Em análise",
  "Aprovada",
  "Rejeitada",
  "Fila de espera",
]);

export const createCandidaturaSchema = z.object({
  vaga_id_vaga: z.coerce
    .number()
    .int("ID da vaga deve ser um número inteiro.")
    .positive("ID da vaga deve ser maior que zero."),
  observacao: z
    .string()
    .trim()
    .max(1000, "Observação deve ter no máximo 1000 caracteres.")
    .optional()
    .nullable(),
});

export const updateCandidaturaStatusSchema = z.object({
  status: statusCandidaturaEnum,
  observacao: z
    .string()
    .trim()
    .max(1000, "Observação deve ter no máximo 1000 caracteres.")
    .optional()
    .nullable(),
});

export type CreateCandidaturaInput = z.infer<typeof createCandidaturaSchema>;
export type UpdateCandidaturaStatusInput = z.infer<
  typeof updateCandidaturaStatusSchema
>;
