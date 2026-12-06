import { z } from "zod";
import { isoDateSchema, todayIsoDate } from "@/lib/validations/common";

export const statusVagaEnum = z.enum(["Aberta", "Preenchida", "Encerrada"]);

export const createVagaSchema = z
  .object({
    titulo: z
      .string()
      .trim()
      .min(3, "Título deve ter pelo menos 3 caracteres.")
      .max(120, "Título deve ter no máximo 120 caracteres."),
    descricao: z
      .string()
      .trim()
      .min(10, "Descrição deve ter pelo menos 10 caracteres.")
      .max(4000, "Descrição deve ter no máximo 4000 caracteres."),
    quantidade_vagas: z.coerce
      .number()
      .int("Quantidade de vagas deve ser um número inteiro.")
      .positive("Quantidade de vagas deve ser maior que zero."),
    carga_horaria: z
      .string()
      .trim()
      .min(2, "Informe a carga horária (ex.: 4h/semana).")
      .max(50, "Carga horária deve ter no máximo 50 caracteres."),
    horario: z
      .string()
      .trim()
      .min(2, "Informe o horário previsto (ex.: Sábados, 08h às 12h).")
      .max(100, "Horário deve ter no máximo 100 caracteres."),
    data_publicacao: isoDateSchema.optional(),
    data_encerramento: isoDateSchema,
    competencia_ids: z
      .array(z.coerce.number().int().positive())
      .max(20, "Selecione no máximo 20 competências.")
      .optional()
      .default([]),
  })
  .refine(
    (data) => {
      const publicacao = data.data_publicacao ?? todayIsoDate();
      return data.data_encerramento >= publicacao;
    },
    {
      path: ["data_encerramento"],
      message: "Data de encerramento deve ser igual ou posterior à data de publicação.",
    }
  );

export const updateVagaSchema = z
  .object({
    titulo: z
      .string()
      .trim()
      .min(3, "Título deve ter pelo menos 3 caracteres.")
      .max(120, "Título deve ter no máximo 120 caracteres.")
      .optional(),
    descricao: z
      .string()
      .trim()
      .min(10, "Descrição deve ter pelo menos 10 caracteres.")
      .max(4000, "Descrição deve ter no máximo 4000 caracteres.")
      .optional(),
    quantidade_vagas: z.coerce
      .number()
      .int("Quantidade de vagas deve ser um número inteiro.")
      .positive("Quantidade de vagas deve ser maior que zero.")
      .optional(),
    carga_horaria: z
      .string()
      .trim()
      .min(2)
      .max(50)
      .optional(),
    horario: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .optional(),
    data_publicacao: isoDateSchema.optional(),
    data_encerramento: isoDateSchema.optional(),
    status_vaga: statusVagaEnum.optional(),
    competencia_ids: z
      .array(z.coerce.number().int().positive())
      .max(20, "Selecione no máximo 20 competências.")
      .optional(),
  })
  .refine(
    (data) => {
      if (data.data_publicacao && data.data_encerramento) {
        return data.data_encerramento >= data.data_publicacao;
      }
      return true;
    },
    {
      path: ["data_encerramento"],
      message: "Data de encerramento deve ser igual ou posterior à data de publicação.",
    }
  );

export type CreateVagaInput = z.infer<typeof createVagaSchema>;
export type UpdateVagaInput = z.infer<typeof updateVagaSchema>;
