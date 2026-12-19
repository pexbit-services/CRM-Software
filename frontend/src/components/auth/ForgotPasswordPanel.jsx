import { useEffect, useState } from 'react';
import { authApi } from '../../api';
import { checkPassword } from '../../utils/passwordPolicy';
import InlineEmailOtp from './InlineEmailOtp';
import PasswordStrengthMeter from './PasswordStrengthMeter';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordPanel({ initialEmail = '', onBack }) {
  const [email, setEmail] = useState(initialEmail);
  const [challengeId, setChallengeId] = useState(null);
  const [maskedEmail, setMaskedEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [resetToken, setResetToken] = useState(null);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [updated, setUpdated] = useState(false);

  useEffect(() => {
    if (!updated) return undefined;
    const timer = window.setTimeout(() => onBack?.(), 1600);
    return () => window.clearTimeout(timer);
  }, [updated, onBack]);

  const resetOtp = () => {
    setChallengeId(null);
    setMaskedEmail('');
    setOtpSent(false);
    setResetToken(null);
  };

  const sendOtp = async () => {
    const currentEmail = email.trim();
    if (!EMAIL_RE.test(currentEmail)) {
      setError('Enter your registered email');
      return false;
    }
    setError('');
    setLoading(true);
    try {
      const res = await authApi.sendForgotPasswordOtp({ email: currentEmail });
      const data = res.data.data;
      setChallengeId(data.challengeId);
      setMaskedEmail(data.maskedEmail);
      setOtpSent(true);
      return true;
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send verification code');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (otp) => {
    setError('');
    setLoading(true);
    try {
      const res = await authApi.verifyForgotPasswordOtp({
        email: email.trim(),
        otp,
        challengeId,
      });
      setResetToken(res.data.data.resetToken);
      setOtpSent(false);
      return true;
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid verification code');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (!checkPassword(password).valid) {
      setError('Password must be 6–12 characters with upper, lower, number, and symbol');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await authApi.resetForgotPassword({
        email: email.trim(),
        newPassword: password,
        resetToken,
      });
      setUpdated(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update password');
    } finally {
      setLoading(false);
    }
  };

  if (updated) {
    return (
      <div className="lq-forgot-success" role="status">
        <span className="lq-forgot-tick" aria-hidden="true">
          ✓
        </span>
        <p>Your Password updated</p>
      </div>
    );
  }

  return (
    <div className="lq-forgot">
      <h1>Reset password</h1>
      <p className="lq-sub">Enter your registered email. We will send a verification code.</p>
      <form onSubmit={savePassword}>
        <label htmlFor="lq-forgot-email">Email</label>
        <div className="lq-f">
          <input
            id="lq-forgot-email"
            type="email"
            value={email}
            placeholder="you@company.com"
            autoComplete="email"
            disabled={Boolean(resetToken)}
            onChange={(e) => {
              setEmail(e.target.value);
              resetOtp();
              setError('');
            }}
          />
        </div>

        {!resetToken ? (
          <InlineEmailOtp
            email={email}
            verified={false}
            maskedEmail={maskedEmail}
            loading={loading}
            otpSent={otpSent}
            requestLabel="Send OTP"
            onRequestOtp={sendOtp}
            onVerify={verifyOtp}
            onResend={sendOtp}
            onCancel={resetOtp}
          />
        ) : (
          <>
            <label htmlFor="lq-forgot-password">New password</label>
            <div className="lq-f">
              <input
                id="lq-forgot-password"
                type="password"
                value={password}
                placeholder="6–12 characters"
                autoComplete="new-password"
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {password ? <PasswordStrengthMeter password={password} /> : null}
            <button className="lq-btn" type="submit" disabled={loading}>
              {loading ? 'Saving…' : 'Save'}
            </button>
          </>
        )}
      </form>
      {error ? (
        <div className="lq-err" role="alert">
          {error}
        </div>
      ) : null}
      <p className="lq-sw">
        <button type="button" className="lq-link" onClick={onBack}>
          Back to sign in
        </button>
      </p>
    </div>
  );
}
