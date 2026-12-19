export const BUSINESS_TIME_ZONE = 'Asia/Amman';
const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: BUSINESS_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit'
});
export function dateKey(date = new Date()) {
  const parts = Object.fromEntries(formatter.formatToParts(date).map(part => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}
export function shiftDate(key, days) {
  const date = new Date(key + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
export function dayStart(key) {
  const noon = new Date(key + 'T12:00:00Z');
  const zone = new Intl.DateTimeFormat('en-US', { timeZone: BUSINESS_TIME_ZONE, timeZoneName: 'shortOffset' })
    .formatToParts(noon).find(part => part.type === 'timeZoneName').value;
  const match = zone.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
  const minutes = match ? (match[1] === '+' ? 1 : -1) * (Number(match[2]) * 60 + Number(match[3] || 0)) : 0;
  return new Date(new Date(key + 'T00:00:00Z').getTime() - minutes * 60000);
}
