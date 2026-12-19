const STAGE_BASE = {
  NEW: 30,
  ASSIGNED: 35,
  CONTACTED: 40,
  INTERESTED: 65,
  FOLLOW_UP: 75,
  CONVERTED: 100,
  NOT_INTERESTED: 5,
  LOST: 0,
};

function dealValuePoints(lead) {
  const raw = lead?.dealValue ?? lead?.value ?? lead?.budget ?? null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return 0;
  if (n >= 500000) return 15;
  if (n >= 100000) return 12;
  if (n >= 25000) return 8;
  if (n >= 5000) return 5;
  return 3;
}

function sourcePoints(source) {
  const s = String(source || '').toUpperCase();
  if (s === 'REFERRAL') return 10;
  if (s === 'WEBSITE' || s === 'WEB') return 5;
  return 0;
}

/** Same derived buy-likelihood score the CRM already shows (0–99). */
export function computeLeadScore(lead) {
  if (!lead) return { score: 0, tier: 'cold' };
  let score = STAGE_BASE[lead.status] ?? 30;
  score += dealValuePoints(lead);
  score += sourcePoints(lead.source);
  score = Math.max(0, Math.min(99, Math.round(score)));
  if (score >= 75) return { score, tier: 'hot' };
  if (score >= 50) return { score, tier: 'warm' };
  return { score, tier: 'cold' };
}
