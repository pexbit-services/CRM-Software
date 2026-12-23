const DAY_MS = 24 * 60 * 60 * 1000;
export const MAX_EXTENSION_DAYS = 365;

/** Why this company cannot simply be extended, or '' when it can. */
export function extensionBlocker(company) {
  if (!company) return 'No company found for this ID.';
  if (company.status !== 'ACTIVE') return 'Company account is not active.';
  if (company.subscriptionStatus !== 'ACTIVE') return 'Company subscription is not activated yet.';
  if (!company.subscription) return 'Company has no subscription record.';
  if (company.subscription.status === 'CANCELLED') return 'Subscription is cancelled.';
  if (company.subscription.status === 'PAST_DUE') return 'Subscription has a payment due.';
  return '';
}

/** Adds days after whatever access is still left, so no remaining time is lost. */
export function extendedRenewsAt({ subscription, trialEndsAt, days, now = new Date() }) {
  if (!Number.isInteger(days) || days < 1 || days > MAX_EXTENSION_DAYS) {
    throw new Error(`Days must be a whole number from 1 to ${MAX_EXTENSION_DAYS}.`);
  }
  const currentEnd = subscription?.status === 'TRIAL' ? trialEndsAt : subscription?.renewsAt;
  const base = Math.max(now.getTime(), currentEnd ? new Date(currentEnd).getTime() : 0);
  return new Date(base + days * DAY_MS);
}
