export const AUTH_CHANGED_EVENT = "rcv-auth-changed";

/**
 * Notifica componentes client (como a Navbar) quando o usuário realiza login ou logout.
 */
export function notifyAuthChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
  }
}

/**
 * Formata datas YYYY-MM-DD para o padrão brasileiro DD/MM/AAAA sem deslocamento de fuso.
 */
export function formatDatePtBr(isoDate: string): string {
  const parts = isoDate.slice(0, 10).split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

/**
 * Formata timestamps ISO para DD/MM/AAAA HH:mm em pt-BR.
 */
export function formatDateTimePtBr(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return isoTimestamp;
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}
