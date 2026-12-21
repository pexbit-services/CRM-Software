import { useEffect, useState } from 'react';
import { billingApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import ModuleEntitlementPicker from './ModuleEntitlementPicker';
import { computePrepaidTotal, formatInr } from '../../constants/modularPricing';
import { openRazorpayCheckout } from '../../utils/razorpayCheckout';
import { getApiErrorMessage } from '../../utils/apiError';

function packageFromModules(modules = []) {
  const hasLeads = modules.includes('LEADS');
  const hasIvr = modules.includes('IVR');
  if (hasLeads && hasIvr) return 'COMBO';
  if (hasIvr) return 'IVR';
  return 'LEADS';
}

export default function SubscribeModal({ open, onClose }) {
  const { user, isSuperAdmin, setSessionFromToken } = useAuth();
  const sub = user?.subscription || {};
  const [choice, setChoice] = useState(() => ({
    packageKey: packageFromModules(sub.modules || user?.modules),
    tier: sub.tier || user?.tier || 'PROFESSIONAL',
    billingCycleMonths: sub.billingCycleMonths || user?.billingCycleMonths || 6,
    desiredSeats: sub.seatCount || 1,
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [contactAdmin, setContactAdmin] = useState(false);

  useEffect(() => {
    if (!open) {
      setContactAdmin(false);
      return undefined;
    }
    const onKey = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const quote = computePrepaidTotal({
    packageKey: choice.packageKey,
    tier: choice.tier,
    billingCycleMonths: choice.billingCycleMonths,
    desiredSeats: choice.desiredSeats,
  });

  const pay = async () => {
    setBusy(true);
    setError('');
    try {
      const entitlement = {
        plan: quote.tier,
        modules: quote.modules,
        tier: quote.tier,
        billingCycleMonths: quote.months,
        seatCount: quote.seatCount,
        desiredSeats: choice.desiredSeats,
      };
      const res = user?.paymentToken
        ? await billingApi.checkoutPublic({ paymentToken: user.paymentToken, ...entitlement })
        : await billingApi.checkout(entitlement);
      const session = res.data.data;
      if (session?.provider !== 'razorpay') {
        throw new Error('Real payment gateway is not configured');
      }
      const payment = await openRazorpayCheckout(session);
      const confirmRes = await billingApi.confirmPayment({
        paymentToken: user?.paymentToken || undefined,
        ...entitlement,
        razorpayOrderId: payment.razorpay_order_id,
        razorpayPaymentId: payment.razorpay_payment_id,
        razorpaySignature: payment.razorpay_signature,
      });
      const token = confirmRes.data?.data?.token || localStorage.getItem('token');
      if (token) await setSessionFromToken(token);
      onClose?.();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Payment failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="subscribe-modal" role="presentation" onClick={onClose}>
      <div
        className="subscribe-modal__card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="subscribe-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="subscribe-modal-title">Subscribe to continue</h2>
        <p>
          {isSuperAdmin
            ? 'Your 10-day free plan has ended. Choose a plan and pay to unlock this workspace.'
            : 'Your 10-day free plan has ended. Subscribe to unlock this workspace.'}
        </p>
        {isSuperAdmin ? (
          <>
            <ModuleEntitlementPicker value={choice} onChange={setChoice} subscribe />
            {error ? <p className="alert-error text-sm">{error}</p> : null}
            <button type="button" className="btn-primary" disabled={busy} onClick={pay}>
              {busy ? 'Opening payment…' : `Pay ${formatInr(quote.total)} and activate`}
            </button>
          </>
        ) : (
          <button type="button" className="btn-primary" onClick={() => setContactAdmin(true)}>
            Subscribe
          </button>
        )}
        <button type="button" className="btn-secondary" onClick={onClose}>
          Close
        </button>
        {!isSuperAdmin && contactAdmin ? (
          <p className="subscribe-modal__contact">Connect with your Super Admin or Manager</p>
        ) : null}
      </div>
    </div>
  );
}
