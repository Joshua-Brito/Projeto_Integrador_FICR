import { describe, expect, it } from "vitest";
import {
  countBusinessDays,
  isSlaBreached,
  SLA_DIAS_UTEIS,
} from "@/lib/business/sla";

describe("RN02 — SLA de 7 dias úteis (src/lib/business/sla.ts)", () => {
  it("mantém constante oficial de SLA igual a 7 dias úteis", () => {
    expect(SLA_DIAS_UTEIS).toBe(7);
  });

  it("retorna 0 quando a data final é igual ou anterior à inicial", () => {
    const segunda = new Date("2026-04-06T10:00:00Z");
    expect(countBusinessDays(segunda, segunda)).toBe(0);
    expect(
      countBusinessDays(segunda, new Date("2026-04-05T10:00:00Z"))
    ).toBe(0);
  });

  it("desconsidera sábados e domingos ao contar dias úteis", () => {
    // 2026-04-03 (sexta) -> 2026-04-06 (segunda) = 1 dia útil
    const sexta = new Date("2026-04-03T14:00:00Z");
    const segunda = new Date("2026-04-06T09:00:00Z");
    expect(countBusinessDays(sexta, segunda)).toBe(1);

    // 2026-04-06 (segunda) -> 2026-04-15 (quarta da semana seguinte) = 7 dias úteis
    const inicio = new Date("2026-04-06T12:00:00Z");
    const seteDiasUteis = new Date("2026-04-15T12:00:00Z");
    expect(countBusinessDays(inicio, seteDiasUteis)).toBe(7);
  });

  it("não marca SLA como vencido exatamente no 7º dia útil (limite inclusivo)", () => {
    const inscricao = "2026-04-06T12:00:00Z"; // Segunda
    const dia7Util = new Date("2026-04-15T18:00:00Z"); // Quarta (7 dias úteis)
    expect(isSlaBreached(inscricao, dia7Util)).toBe(false);
  });

  it("marca SLA como vencido a partir do 8º dia útil sem resposta", () => {
    const inscricao = "2026-04-06T12:00:00Z"; // Segunda
    const dia8Util = new Date("2026-04-16T09:00:00Z"); // Quinta (8 dias úteis)
    expect(isSlaBreached(inscricao, dia8Util)).toBe(true);
  });

  it("retorna false para datas inválidas sem lançar exceção", () => {
    expect(isSlaBreached("data-invalida")).toBe(false);
  });
});
