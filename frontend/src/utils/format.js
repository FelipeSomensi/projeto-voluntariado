/**
 * As datas dos eventos são do tipo DATE (sem horário) e chegam da API como
 * meia-noite UTC. Por isso são lidas em UTC: no fuso do Brasil (UTC-3),
 * ler em horário local mostraria o dia anterior.
 */
export function formatDate(value) {
  return new Date(value).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

export function toDateInput(value) {
  const date = new Date(value);
  const pad = (number) => String(number).padStart(2, '0');
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}
