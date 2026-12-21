export function planValidityEnd(user) {
  const sub = user?.subscription || user?.company?.subscription || null;
  const status = String(sub?.status || user?.subscriptionStatus || '').toUpperCase();
  const trialEnds = user?.trialEndsAt || user?.company?.trialEndsAt || null;
  if (user?.workspaceLocked || status === 'TRIAL' || user?.subscriptionStatus !== 'ACTIVE') {
    return { endsAt: trialEnds || sub?.renewsAt || null, free: true };
  }
  return { endsAt: sub?.renewsAt || trialEnds || null, free: false };
}

export function planCountdown(endsAt, now = Date.now()) {
  if (!endsAt) return null;
  const end = new Date(endsAt).getTime();
  if (Number.isNaN(end)) return null;
  const diff = end - now;
  const expired = diff <= 0;
  const total = Math.max(0, Math.floor(diff / 1000));
  return {
    expired,
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
    endsAt: new Date(end),
  };
}

export function planValidityLabel(user) {
  const { free } = planValidityEnd(user);
  if (free) return 'Free Plan valid till';
  const plan = String(user?.plan || user?.company?.plan || 'Plan');
  const named = plan.charAt(0) + plan.slice(1).toLowerCase();
  return `${named} Plan valid till`;
}
