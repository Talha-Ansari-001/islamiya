/**
 * Normalise a MySQL DATE / ISO timestamp to a 'YYYY-MM-DD' calendar date.
 * Calendar values ('2026-12-15') pass through untouched; timestamps are read
 * with local getters so the UTC instant cannot shift the day.
 */
export function toCalendarDate(value) {
  if (!value) return '';
  const text = String(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
