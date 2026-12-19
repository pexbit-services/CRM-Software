const TZ = 'Asia/Kolkata';

function partsInIst(date = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const [year, month, day] = fmt.format(date).split('-').map(Number);
  return { year, month, day };
}

function istMidnightUtc(year, month, day) {
  const utcGuess = Date.UTC(year, month - 1, day, 0, 0, 0) - 5.5 * 60 * 60 * 1000;
  return new Date(utcGuess);
}

function addDays(year, month, day, delta) {
  const utc = Date.UTC(year, month - 1, day + delta);
  const d = new Date(utc);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

function weekdayIst(year, month, day) {
  const noon = new Date(Date.UTC(year, month - 1, day, 6, 30, 0));
  const name = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short' }).format(noon);
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(name);
}

export function todayIstLabel(now = new Date()) {
  const { year, month, day } = partsInIst(now);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function resolveDateRange(token, custom = {}, now = new Date()) {
  const today = partsInIst(now);
  const startOf = (y, m, d) => istMidnightUtc(y, m, d);
  const endOf = (y, m, d) => new Date(istMidnightUtc(y, m, d).getTime() + 24 * 60 * 60 * 1000 - 1);
  const range = (from, to) => ({
    from: startOf(from.year, from.month, from.day),
    to: endOf(to.year, to.month, to.day),
  });

  const key = String(token || 'today');
  if (key === 'today') return range(today, today);
  if (key === 'yesterday') {
    const y = addDays(today.year, today.month, today.day, -1);
    return range(y, y);
  }
  if (key === 'tomorrow') {
    const y = addDays(today.year, today.month, today.day, 1);
    return range(y, y);
  }
  if (key === 'this_week' || key === 'last_week') {
    const dow = weekdayIst(today.year, today.month, today.day);
    const mondayOffset = dow === 0 ? -6 : 1 - dow;
    const monday = addDays(
      today.year,
      today.month,
      today.day,
      mondayOffset + (key === 'last_week' ? -7 : 0)
    );
    const sunday = addDays(monday.year, monday.month, monday.day, 6);
    return range(monday, sunday);
  }
  if (key === 'last_7_days') {
    const from = addDays(today.year, today.month, today.day, -6);
    return range(from, today);
  }
  if (key === 'this_month') {
    const from = { year: today.year, month: today.month, day: 1 };
    return range(from, today);
  }
  if (key === 'last_month') {
    const firstThis = { year: today.year, month: today.month, day: 1 };
    const lastPrev = addDays(firstThis.year, firstThis.month, firstThis.day, -1);
    const firstPrev = { year: lastPrev.year, month: lastPrev.month, day: 1 };
    return range(firstPrev, lastPrev);
  }
  if (key === 'last_30_days') {
    const from = addDays(today.year, today.month, today.day, -29);
    return range(from, today);
  }
  if (key === 'custom') {
    const from = String(custom.from || '');
    const to = String(custom.to || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
      throw Object.assign(new Error('Invalid date range'), { statusCode: 400 });
    }
    const [fy, fm, fd] = from.split('-').map(Number);
    const [ty, tm, td] = to.split('-').map(Number);
    return range({ year: fy, month: fm, day: fd }, { year: ty, month: tm, day: td });
  }
  throw Object.assign(new Error('Unknown date range'), { statusCode: 400 });
}

export const PEX_TIMEZONE = TZ;
