import { useState, useRef, useEffect } from 'react';

const DIGITS = 6;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_COOLDOWN_SEC = 45;

export default function InlineEmailOtp({
  email,
  verified,
  maskedEmail,
  loading,
  otpSent,
  onRequestOtp,
  onVerify,
  onResend,
  onCancel,
  requestLabel = 'Verify OTP',
}) {
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [expanded, setExpanded] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const inputs = useRef([]);
  const inFlight = useRef(false);
  const onCancelRef = useRef(onCancel);
  const historyArmed = useRef(false);
  onCancelRef.current = onCancel;

  const validEmail = EMAIL_RE.test(String(email || '').trim());

  useEffect(() => {
    if (!otpSent) {
      setExpanded(false);
      setDigits(['', '', '', '', '', '']);
    } else {
      setExpanded(true);
      setCooldown(RESEND_COOLDOWN_SEC);
      setTimeout(() => inputs.current[0]?.focus(), 120);
    }
  }, [otpSent]);

  useEffect(() => {
    if (!otpSent || verified) return undefined;
    if (!window.history.state?.pexEmailOtp) {
      window.history.pushState({ pexEmailOtp: true }, '');
    }
    historyArmed.current = true;
    const onPop = () => {
      historyArmed.current = false;
      setExpanded(false);
      setDigits(['', '', '', '', '', '']);
      onCancelRef.current?.();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [otpSent, verified]);

  useEffect(() => {
    if (!verified) return;
    setExpanded(false);
    setDigits(['', '', '', '', '', '']);
  }, [verified]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleChange = (index, value) => {
    const cleaned = String(value || '').replace(/\D/g, '');
    const next = [...digits];
    if (!cleaned) {
      next[index] = '';
      setDigits(next);
      return;
    }
    next[index] = cleaned.slice(-1);
    setDigits(next);
    const nextIndex = Math.min(index + 1, DIGITS - 1);
    if (nextIndex < DIGITS && inputs.current[nextIndex]) {
      inputs.current[nextIndex].focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key !== 'Backspace') return;
    if (digits[index]) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }
    if (index > 0) {
      const next = [...digits];
      next[index - 1] = '';
      setDigits(next);
      inputs.current[index - 1]?.focus();
    }
  };

  const handleBack = () => {
    historyArmed.current = false;
    if (window.history.state?.pexEmailOtp) {
      window.history.replaceState({}, '');
    }
    setExpanded(false);
    setDigits(['', '', '', '', '', '']);
    onCancel?.();
  };

  const handlePaste = (e) => {
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, DIGITS);
    if (text.length === DIGITS) {
      setDigits(text.split(''));
      inputs.current[DIGITS - 1]?.focus();
    }
  };

  const code = digits.join('');
  const complete = code.length === DIGITS && digits.every((d) => d !== '');

  const handleRequest = async () => {
    if (inFlight.current || loading) return;
    inFlight.current = true;
    try {
      const ok = await onRequestOtp();
      if (ok !== false) {
        setExpanded(true);
        setCooldown(RESEND_COOLDOWN_SEC);
      }
    } finally {
      inFlight.current = false;
    }
  };

  const handleResend = async () => {
    if (inFlight.current || loading || cooldown > 0) return;
    inFlight.current = true;
    try {
      const ok = await onResend();
      if (ok !== false) {
        setDigits(['', '', '', '', '', '']);
        setCooldown(RESEND_COOLDOWN_SEC);
        setTimeout(() => inputs.current[0]?.focus(), 80);
      }
    } finally {
      inFlight.current = false;
    }
  };

  if (!validEmail) return null;

  if (verified) {
    return (
      <div className="auth-email-otp-inline auth-email-otp-inline--verified" role="status">
        <span className="auth-email-otp-badge">✓</span>
        <span>Email verified</span>
      </div>
    );
  }

  return (
    <div className="auth-email-otp-inline">
      {!expanded && (
        <button
          type="button"
          className="auth-verify-otp-btn"
          disabled={loading || inFlight.current}
          onClick={handleRequest}
        >
          <span className="auth-verify-otp-btn-shine" aria-hidden="true" />
          <span className="auth-verify-otp-btn-text">
            {loading ? 'Sending code…' : requestLabel}
          </span>
        </button>
      )}

      {expanded && (
        <div className="auth-email-otp-panel">
          <div className="auth-email-otp-panel-glow" aria-hidden="true" />
          <p className="auth-email-otp-panel-hint">
            Enter the 6-digit code sent to <strong>{maskedEmail || email}</strong>
          </p>
          <div className="email-verify-otp-row auth-email-otp-digits">
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => {
                  inputs.current[i] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                className={`email-verify-digit ${d ? 'filled' : ''}`}
                value={d}
                onChange={(e) => handleChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                onPaste={handlePaste}
                autoComplete="one-time-code"
                aria-label={`Digit ${i + 1}`}
              />
            ))}
          </div>
          <div className="auth-email-otp-actions">
            <button
              type="button"
              className="auth-submit auth-email-otp-submit"
              disabled={!complete || loading}
              onClick={() => onVerify(code)}
            >
              {loading ? 'Verifying…' : 'Confirm OTP'}
            </button>
            <button
              type="button"
              className="email-verify-resend"
              disabled={loading || cooldown > 0}
              onClick={handleResend}
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
            </button>
            <button type="button" className="email-verify-resend" onClick={handleBack}>
              Back
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
