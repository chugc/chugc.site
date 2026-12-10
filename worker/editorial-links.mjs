// Only site-relative paths and ordinary HTTPS URLs can appear in public links.
// Return null for invalid values; the empty string means no link.
export function editorialLink(value) {
  if (value === undefined || value === '') return '';
  if (typeof value !== 'string' || value.length > 1000 || value !== value.trim() || /[\u0000-\u0020\u007f\\]/.test(value)) return null;
  if (value.startsWith('/')) {
    if (value.startsWith('//')) return null;
    return value;
  }
  if (!/^https:\/\//i.test(value)) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || !url.hostname || url.username || url.password) return null;
    return value;
  } catch { return null; }
}
