import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { aiApi, billingApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { AI_ASSISTANT_NAME, aiAddonQuote, formatInr } from '../../constants/modularPricing';
import { openRazorpayCheckout } from '../../utils/razorpayCheckout';
import { getApiErrorMessage } from '../../utils/apiError';

const FEATURES = [
  'Answers about your customers in Hindi, English and Hinglish',
  'Shows its working steps',
  "Today's top priorities",
  'Message drafts',
  'Call summaries',
  'Missed-call and problem alerts',
  'Every action needs your confirmation',
];

export default function PexAiPlanCard() {
  const { user, isSuperAdmin, setSessionFromToken } = useAuth();
  const entitled = user?.aiEntitled === true;
  const quote = aiAddonQuote();
  const [usage, setUsage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!entitled) return undefined;
    aiApi
      .pexUsage()
      .then((res) => setUsage(res.data?.data || null))
      .catch(() => setUsage(null));
    return undefined;
  }, [entitled]);

  const upgrade = async () => {
    if (!isSuperAdmin) return;
    setBusy(true);
    setError('');
    try {
      const res = await billingApi.aiCheckout();
      const session = res.data.data;
      if (session?.provider !== 'razorpay') {
        throw new Error('Real payment gateway is not configured');
      }
      const payment = await openRazorpayCheckout(session);
      await billingApi.aiConfirm({
        razorpayOrderId: payment.razorpay_order_id,
        razorpayPaymentId: payment.razorpay_payment_id,
        razorpaySignature: payment.razorpay_signature,
      });
      const token = localStorage.getItem('token');
      if (token) await setSessionFromToken(token);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not start Pex AI payment'));
    } finally {
      setBusy(false);
    }
  };

  const saveProAccess = async (proAccess) => {
    await aiApi.savePexProAccess({ proAccess });
    setUsage((prev) => ({ ...(prev || {}), proAccess }));
  };

  return (
    <div id="plan-pex-ai" className="profile-card pex-ai-plan-card">
      <div className="profile-card-head">
        <div className="pex-ai-plan-card__copy">
          <h2 className="profile-card-title">{entitled ? AI_ASSISTANT_NAME : 'Unlock Pex AI'}</h2>
          <p className="profile-card-sub">
            {entitled
              ? 'Active'
              : 'Get answers about your customers in Hindi, English and Hinglish.'}
          </p>
        </div>
        <span
          className={`profile-verified-badge ${entitled ? '' : 'profile-verified-badge--warn'}`}
        >
          {entitled ? 'Active' : 'Locked'}
        </span>
      </div>

      {!entitled ? (
        <div className="pex-ai-plan-card__body">
          <ul className="pex-ai-plan-card__features">
            {FEATURES.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className="pex-ai-plan-card__price">
            Pex AI add-on: {formatInr(quote.base)} + GST {quote.gstPercent}% ({formatInr(quote.gst)}
            )
          </p>
          <p className="text-sm text-muted">Total payable: {formatInr(quote.total)}</p>
          {isSuperAdmin ? (
            <button type="button" className="btn-primary" onClick={upgrade} disabled={busy}>
              {busy ? 'Opening payment…' : `Pay ${formatInr(quote.total)} to unlock Pex AI`}
            </button>
          ) : (
            <p className="text-sm text-muted">Your Super Admin can upgrade to unlock Pex AI.</p>
          )}
          {error ? <p className="text-sm">{error}</p> : null}
        </div>
      ) : (
        <>
          <p className="text-sm mb-2">
            This month: {usage?.used ?? 0} of {usage?.limit ?? 0} credits
          </p>
          {isSuperAdmin ? (
            <label className="text-sm">
              Pro model and Max effort
              <select
                className="input"
                value={usage?.proAccess || 'admins'}
                onChange={(e) => saveProAccess(e.target.value)}
              >
                <option value="admins">Super Admin and Managers</option>
                <option value="everyone">Everyone</option>
              </select>
            </label>
          ) : null}
          <p className="text-sm mt-2">
            Call summaries this month: {usage?.callSummaryMinutesUsed ?? 0} of{' '}
            {usage?.callSummaryMinutesLimit ?? 0} minutes
          </p>
          {isSuperAdmin ? (
            <label className="text-sm mt-2">
              Call summaries
              <select
                className="input"
                value={usage?.callSummaries ? 'on' : 'off'}
                onChange={async (e) => {
                  const enabled = e.target.value === 'on';
                  await aiApi.savePexCallSummaries({ enabled });
                  setUsage((prev) => ({ ...(prev || {}), callSummaries: enabled }));
                }}
              >
                <option value="off">Off</option>
                <option value="on">On</option>
              </select>
            </label>
          ) : (
            <p className="text-sm text-muted">
              Call summaries: {usage?.callSummaries ? 'On' : 'Off'}
            </p>
          )}
          <p className="text-sm text-muted mt-2">
            Call recording consent announcement: [PLACEHOLDER — not configured in this CRM]
          </p>
          {isSuperAdmin ? (
            <p className="text-sm text-muted mt-2">
              Learned score stays in shadow mode
              {usage?.shadowScore?.status ? ` (${usage.shadowScore.status})` : ''}. Visible scores
              stay the current rule score until you opt in and the learned score beats the baseline.
            </p>
          ) : null}
          {isSuperAdmin && usage?.shadowScore?.beatsBaseline ? (
            <button
              type="button"
              className="btn-secondary text-sm mt-2"
              onClick={async () => {
                const optedIn = !usage?.shadowScore?.optedIn;
                const res = await aiApi.savePexShadowScore({ optedIn });
                setUsage((prev) => ({
                  ...(prev || {}),
                  shadowScore: { ...(prev?.shadowScore || {}), ...res.data.data },
                }));
              }}
            >
              {usage?.shadowScore?.optedIn ? 'Use rule score' : 'Use learned score'}
            </button>
          ) : null}
          <p className="text-sm text-muted">
            <Link to="/dashboard">Go to Dashboard</Link>
          </p>
        </>
      )}
    </div>
  );
}
