/**
 * Regra de Negócio RN02 — SLA de 7 dias úteis para triagem de candidaturas.
 *
 * As ONGs têm até 7 dias úteis para alterar o status de uma candidatura
 * inicialmente em "Em análise". Caso o prazo vença sem resposta, o sistema
 * gera alerta automático para a instituição via Cron Job.
 */

export const SLA_DIAS_UTEIS = 7;

/**
 * Conta quantos dias úteis completos (segunda a sexta-feira) se passaram
 * entre `startDate` e `endDate`, usando datas normalizadas em UTC.
 */
export function countBusinessDays(startDate: Date, endDate: Date): number {
  const start = new Date(
    Date.UTC(
      startDate.getUTCFullYear(),
      startDate.getUTCMonth(),
      startDate.getUTCDate()
    )
  );
  const end = new Date(
    Date.UTC(
      endDate.getUTCFullYear(),
      endDate.getUTCMonth(),
      endDate.getUTCDate()
    )
  );

  if (end <= start) {
    return 0;
  }

  let businessDays = 0;
  const cursor = new Date(start);

  while (cursor < end) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    const dayOfWeek = cursor.getUTCDay();
    // 0 = domingo, 6 = sábado
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      businessDays += 1;
    }
  }

  return businessDays;
}

/**
 * Indica se o prazo de SLA de 7 dias úteis (RN02) foi ultrapassado.
 */
export function isSlaBreached(
  dataInscricao: string | Date,
  referenceDate: Date = new Date(),
  maxBusinessDays: number = SLA_DIAS_UTEIS
): boolean {
  const start =
    typeof dataInscricao === "string" ? new Date(dataInscricao) : dataInscricao;

  if (Number.isNaN(start.getTime())) {
    return false;
  }

  return countBusinessDays(start, referenceDate) > maxBusinessDays;
}
