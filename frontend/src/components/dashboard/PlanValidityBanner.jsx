import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { planCountdown, planValidityEnd, planValidityLabel } from '../../utils/planValidity';

function pad(n) {
  return String(n).padStart(2, '0');
}

export default function PlanValidityBanner() {
  const { user } = useAuth();
  const [now, setNow] = useState(() => Date.now());
  const { endsAt, free } = planValidityEnd(user);
  const countdown = planCountdown(endsAt, now);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!countdown) return null;

  const till = countdown.endsAt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="plan-validity-banner" role="status">
      <p className="plan-validity-banner__label">
        {free && countdown.expired ? 'Free Plan ended' : `${planValidityLabel(user)} ${till}`}
      </p>
      <p className="plan-validity-banner__clock">
        {countdown.expired
          ? 'Expired'
          : `Time left ${countdown.days}d ${pad(countdown.hours)}h ${pad(countdown.minutes)}m ${pad(countdown.seconds)}s`}
      </p>
    </div>
  );
}
