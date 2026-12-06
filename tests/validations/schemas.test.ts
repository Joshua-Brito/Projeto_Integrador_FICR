import { describe, expect, it } from "vitest";
import { registerSchema } from "@/lib/validations/auth";
import { createVagaSchema } from "@/lib/validations/vaga";
import {
  createCandidaturaSchema,
  updateCandidaturaStatusSchema,
} from "@/lib/validations/candidatura";

describe("Validações Zod (Auth/LGPD, Vagas e Candidaturas)", () => {
  it("normaliza CPF com máscara e aceita cadastro de Voluntário com aceite_lgpd = true", () => {
    const parsed = registerSchema.parse({
      tipo: "voluntario",
      email: "MARIA@Exemplo.com",
      password: "SenhaForte123",
      nome: "Maria Oliveira",
      cpf: "123.456.789-01",
      data_nascimento: "1998-03-20",
      aceite_lgpd: true,
    });

    expect(parsed.tipo).toBe("voluntario");
    expect(parsed.email).toBe("maria@exemplo.com");
    if (parsed.tipo === "voluntario") {
      expect(parsed.cpf).toBe("12345678901");
    }
  });

  it("rejeita cadastro sem aceite obrigatório da LGPD (RNF03)", () => {
    const result = registerSchema.safeParse({
      tipo: "ong",
      email: "contato@ong.org",
      password: "SenhaForte123",
      nome: "ONG Exemplo",
      cnpj: "11.222.333/0001-81",
      aceite_lgpd: false,
    });

    expect(result.success).toBe(false);
  });

  it("rejeita CPF/CNPJ com dígitos repetidos ou tamanho incorreto", () => {
    const cpfInvalido = registerSchema.safeParse({
      tipo: "voluntario",
      email: "teste@exemplo.com",
      password: "SenhaForte123",
      nome: "Teste",
      cpf: "111.111.111-11",
      data_nascimento: "2000-01-01",
      aceite_lgpd: true,
    });
    expect(cpfInvalido.success).toBe(false);

    const cnpjInvalido = registerSchema.safeParse({
      tipo: "ong",
      email: "ong@exemplo.org",
      password: "SenhaForte123",
      nome: "ONG",
      cnpj: "12345",
      aceite_lgpd: true,
    });
    expect(cnpjInvalido.success).toBe(false);
  });

  it("rejeita vaga com quantidade_vagas <= 0 ou data_encerramento anterior à publicação", () => {
    const qtdZero = createVagaSchema.safeParse({
      titulo: "Apoio Educacional",
      descricao: "Acompanhamento de alunos no contraturno escolar.",
      quantidade_vagas: 0,
      carga_horaria: "4h/semana",
      horario: "Sábados",
      data_publicacao: "2026-04-10",
      data_encerramento: "2026-04-20",
    });
    expect(qtdZero.success).toBe(false);

    const dataInvertida = createVagaSchema.safeParse({
      titulo: "Apoio Educacional",
      descricao: "Acompanhamento de alunos no contraturno escolar.",
      quantidade_vagas: 2,
      carga_horaria: "4h/semana",
      horario: "Sábados",
      data_publicacao: "2026-04-20",
      data_encerramento: "2026-04-10",
    });
    expect(dataInvertida.success).toBe(false);
  });

  it("valida payloads de criação e triagem de candidatura", () => {
    expect(
      createCandidaturaSchema.safeParse({
        vaga_id_vaga: 3,
        observacao: "Disponível aos sábados.",
      }).success
    ).toBe(true);

    expect(
      updateCandidaturaStatusSchema.safeParse({
        status: "StatusInexistente",
      }).success
    ).toBe(false);

    expect(
      updateCandidaturaStatusSchema.safeParse({
        status: "Fila de espera",
        observacao: "Entraremos em contato caso abra nova vaga.",
      }).success
    ).toBe(true);
  });
});
