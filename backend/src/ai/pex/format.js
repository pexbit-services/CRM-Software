export function formatInr(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return '';
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(Math.round(n));
  const raw = String(abs);
  if (raw.length <= 3) return `${sign}₹${raw}`;
  const last3 = raw.slice(-3);
  const rest = raw.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${sign}₹${rest},${last3}`;
}

export function maskPhoneLast4(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 4) return '••••';
  return `•••• ${digits.slice(-4)}`;
}

export function wantsFullPhone(question) {
  const q = String(question || '').toLowerCase();
  return /(phone|mobile|number|नंबर|फ़ोन|फोन).*(full|pura|पूरा)|full (phone|number)|pura number/.test(
    q
  );
}
