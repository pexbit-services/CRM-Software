import prisma from '../../config/db.js';

let tableReady = null;

export function alertLocalWritesAllowed() {
  const url = process.env.DATABASE_URL || '';
  return /localhost|127\.0\.0\.1/.test(url);
}

export async function alertTablesReady() {
  if (tableReady === true) return true;
  try {
    const rows = await prisma.$queryRaw`
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'pex_missed_call_alerts'
      LIMIT 1
    `;
    tableReady = rows.length > 0;
    return tableReady;
  } catch {
    tableReady = false;
    return false;
  }
}

export function resetAlertTableCache() {
  tableReady = null;
}

export async function alertsWritable() {
  return alertLocalWritesAllowed() && (await alertTablesReady());
}

export function phoneKey(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.slice(-10);
}

export function settingOn(value, fallback = true) {
  if (value == null || value === '') return fallback;
  return String(value) !== 'false';
}
