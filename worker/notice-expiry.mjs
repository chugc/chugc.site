// An optional, editor-chosen last day. Dates are calendar dates in Bangladesh
// (UTC+06:00); the notice remains visible through the end of that day.
// Expiration only affects public display. It never deletes or archives data.
export function validateNoticeExpiry(value) {
  if (value === undefined || value === '') return '';
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('invalid_document');
  const date = new Date(value + 'T00:00:00.000Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0,10) !== value) throw new Error('invalid_document');
  return value;
}
export function noticeHasExpired(value, now = Date.now()) {
  const date=validateNoticeExpiry(value);
  if (!date) return false;
  const bangladeshToday=new Date(now + 6*60*60*1000).toISOString().slice(0,10);
  return date < bangladeshToday;
}
