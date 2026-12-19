import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api';
import AuthMarketingPanel from '../components/auth/AuthMarketingPanel';
import AuthFormPanel from '../components/auth/AuthFormPanel';
import OAuthButtons from '../components/auth/OAuthButtons';
import InlineEmailOtp from '../components/auth/InlineEmailOtp';
import PasswordStrengthMeter from '../components/auth/PasswordStrengthMeter';
import { normalizePhoneInput } from '../utils/phoneVerifySession';
import ModuleEntitlementPicker from '../components/billing/ModuleEntitlementPicker';
import PaymentStep from '../components/billing/PaymentStep';
import { PAGE_SEO } from '../constants/marketingSeo';
import MarketingSEO from '../components/marketing/MarketingSEO';
import { checkPassword } from '../utils/passwordPolicy';
import { PACKAGE_META, computePrepaidTotal } from '../constants/modularPricing';
import { markBrandLogoSetupPending } from '../utils/brandLogoSetup';
import LiquidAuth from '../components/auth/LiquidAuth';
import ForgotPasswordPanel from '../components/auth/ForgotPasswordPanel';

const REMEMBER_KEY = 'crm-remember-email';

function isTier(t) {
  return ['STARTER', 'PROFESSIONAL', 'ENTERPRISE'].includes(t);
}

function kitEmailValue(kitMode) {
  const id = kitMode === 'up' ? 'lq-e2' : 'lq-e1';
  return document.getElementById(id)?.value || '';
}

export default function Login() {
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState(() =>
    searchParams.get('mode') === 'register' ? 'register' : 'signin'
  );
  const [email, setEmail] = useState(() => localStorage.getItem(REMEMBER_KEY) || '');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [role, setRole] = useState('SALES_EMPLOYEE');
  const [selectedPlan, setSelectedPlan] = useState('PROFESSIONAL');
  const [entitlement, setEntitlement] = useState(() => {
    const q = computePrepaidTotal({
      packageKey: 'COMBO',
      tier: 'PROFESSIONAL',
      billingCycleMonths: 6,
      desiredSeats: 5,
    });
    return {
      packageKey: 'COMBO',
      modules: q.modules,
      tier: 'PROFESSIONAL',
      billingCycleMonths: 6,
      desiredSeats: 5,
      seatCount: q.seatCount,
      extraSeats: q.extraSeats,
      quote: q,
    };
  });
  const [setup, setSetup] = useState({ canRegisterSuperAdmin: true, emailOtpRequired: true });
  const [workspaceMode, setWorkspaceMode] = useState('create');
  const [paymentSession, setPaymentSession] = useState(null);
  const [remember, setRemember] = useState(!!localStorage.getItem(REMEMBER_KEY));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [oauthProviders, setOauthProviders] = useState([]);
  const [challengeId, setChallengeId] = useState(null);
  const [maskedEmail, setMaskedEmail] = useState('');
  const [emailVerifyToken, setEmailVerifyToken] = useState(null);
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [signupStep, setSignupStep] = useState(1);
  const [forgotOpen, setForgotOpen] = useState(false);
  const { login, setSessionFromToken } = useAuth();
  const navigate = useNavigate();
  const emailOtpRequired = setup.emailOtpRequired !== false;
  const kitMode = mode === 'register' ? 'up' : 'in';
  const initialKitMode = useRef(kitMode).current;
  const onEmailChangeRef = useRef(null);

  const resetEmailVerification = () => {
    setChallengeId(null);
    setMaskedEmail('');
    setEmailVerifyToken(null);
    setEmailOtpSent(false);
  };

  const resetAllVerification = () => {
    resetEmailVerification();
  };

  const onEmailChange = (value) => {
    setEmail(value);
    resetEmailVerification();
  };
  onEmailChangeRef.current = onEmailChange;

  useEffect(() => {
    const oauthErr = searchParams.get('oauth_error');
    if (oauthErr) setError(decodeURIComponent(oauthErr));
    const modeParam = searchParams.get('mode');
    if (modeParam === 'register') setMode('register');
    const planParam = searchParams.get('plan');
    if (planParam && isTier(planParam)) {
      setSelectedPlan(planParam);
    }
    const packageParam = (searchParams.get('package') || '').toUpperCase();
    const tierParam = (searchParams.get('tier') || searchParams.get('plan') || '').toUpperCase();
    const cycleParam = parseInt(searchParams.get('cycle') || searchParams.get('months') || '', 10);
    const seatsParam = parseInt(searchParams.get('seats') || '', 10);
    const extraParam = parseInt(searchParams.get('extraSeats') || '', 10);
    if (
      PACKAGE_META[packageParam] ||
      isTier(tierParam) ||
      [3, 6, 12].includes(cycleParam) ||
      seatsParam ||
      extraParam
    ) {
      const packageKey = PACKAGE_META[packageParam] ? packageParam : 'COMBO';
      const tier = isTier(tierParam) ? tierParam : 'PROFESSIONAL';
      const billingCycleMonths = [3, 6, 12].includes(cycleParam) ? cycleParam : 6;
      const desiredSeats = seatsParam > 0 ? seatsParam : 5;
      const quote = computePrepaidTotal({
        packageKey,
        tier,
        billingCycleMonths,
        desiredSeats,
      });
      setEntitlement({
        packageKey,
        modules: quote.modules,
        tier,
        billingCycleMonths,
        desiredSeats,
        seatCount: quote.seatCount,
        extraSeats: quote.extraSeats,
        quote,
      });
      setSelectedPlan(tier);
    }
  }, [searchParams]);

  useEffect(() => {
    const id = 'lq-poppins-font';
    if (document.getElementById(id)) return undefined;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap';
    document.head.appendChild(link);
    return undefined;
  }, []);

  useEffect(() => {
    authApi
      .setupStatus()
      .then((res) => setSetup(res.data.data))
      .catch(() => {});
    authApi
      .oauthProviders()
      .then((res) => setOauthProviders(res.data.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(REMEMBER_KEY) || '';
    const emailEl = document.getElementById('lq-e1');
    if (saved && emailEl && !emailEl.value) emailEl.value = saved;
    const rememberEl = document.querySelector('.lq-in input[name="remember"]');
    if (saved && rememberEl) rememberEl.checked = true;
  }, []);

  useEffect(() => {
    const card = document.querySelector('.lq-card');
    if (!card) return undefined;
    const syncMode = () => {
      const next = card.getAttribute('data-mode') === 'up' ? 'register' : 'signin';
      setMode((prev) => {
        if (prev === next) return prev;
        setError('');
        setChallengeId(null);
        setMaskedEmail('');
        setEmailVerifyToken(null);
        setEmailOtpSent(false);
        setSignupStep(1);
        return next;
      });
    };
    const obs = new MutationObserver(syncMode);
    obs.observe(card, { attributes: true, attributeFilter: ['data-mode'] });
    return () => obs.disconnect();
  }, [paymentSession]);

  useEffect(() => {
    const onInput = (e) => {
      const t = e.target;
      if (!(t instanceof HTMLInputElement)) return;
      if (t.id === 'lq-e1' || t.id === 'lq-e2') onEmailChangeRef.current?.(t.value);
      if (t.id === 'lq-p1' || t.id === 'lq-p2') setPassword(t.value);
      if (t.id === 'lq-n2') setName(t.value);
    };
    document.addEventListener('input', onInput);
    return () => document.removeEventListener('input', onInput);
  }, []);

  const sendEmailOtp = async () => {
    const currentEmail = (email || kitEmailValue(kitMode)).trim();
    if (!currentEmail) {
      setError('Enter your email first');
      return false;
    }
    if (currentEmail !== email) setEmail(currentEmail);
    setError('');
    setLoading(true);
    try {
      const res = await authApi.sendEmailOtp({ email: currentEmail });
      const data = res.data.data;
      setChallengeId(data.challengeId);
      setMaskedEmail(data.maskedEmail);
      setEmailOtpSent(true);
      if (data?.devOtp) {
        // Local/test only — production never returns this field.
        console.info('[dev] Email OTP:', data.devOtp);
      }
      return true;
    } catch (err) {
      const apiMsg = err.response?.data?.message;
      const status = err.response?.status;
      const network =
        err.code === 'ERR_NETWORK' ||
        err.code === 'ECONNABORTED' ||
        !err.response ||
        status === 502 ||
        status === 504;
      setError(
        apiMsg ||
          (network
            ? 'Sign-in service is unreachable right now. Wait a few seconds and tap Resend — if this keeps happening after deploy, SMTP / mail Lambda is not configured.'
            : 'Could not send verification code. Check the email and try again in a moment.')
      );
      return false;
    } finally {
      setLoading(false);
    }
  };

  const verifyEmailOtp = async (otp) => {
    const currentEmail = (email || kitEmailValue(kitMode)).trim();
    setError('');
    setLoading(true);
    try {
      const res = await authApi.verifyEmailOtp({ email: currentEmail, otp, challengeId });
      setEmailVerifyToken(res.data.data.emailVerifyToken);
      setEmailOtpSent(false);
      return true;
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid verification code');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const completeRegister = async (overrides = {}) => {
    const nextName = overrides.name ?? name;
    const nextEmail = overrides.email ?? email;
    const nextPassword = overrides.password ?? password;
    const nextPhone = overrides.phone ?? phone;
    const phoneNorm = normalizePhoneInput(nextPhone);
    const isCreatingWorkspace = workspaceMode === 'create';
    const payload = {
      name: nextName,
      email: nextEmail,
      phone: phoneNorm,
      password: nextPassword,
      role: isCreatingWorkspace ? undefined : role,
      companyName: companyName || undefined,
      plan: isCreatingWorkspace ? entitlement.tier || selectedPlan : undefined,
      modules: isCreatingWorkspace ? entitlement.modules : undefined,
      tier: isCreatingWorkspace ? entitlement.tier : undefined,
      billingCycleMonths: isCreatingWorkspace ? entitlement.billingCycleMonths : undefined,
      seatCount: isCreatingWorkspace
        ? entitlement.seatCount || entitlement.desiredSeats
        : undefined,
      desiredSeats: isCreatingWorkspace ? entitlement.desiredSeats : undefined,
      extraSeats: isCreatingWorkspace ? entitlement.extraSeats || 0 : undefined,
      createWorkspace: isCreatingWorkspace,
      emailVerifyToken,
    };
    const res = await authApi.register(payload);
    const data = res.data.data;

    if (data?.needsPayment) {
      setPaymentSession({
        paymentToken: data.paymentToken,
        planDetails: data.planDetails,
        modules: entitlement.modules,
        tier: entitlement.tier,
        billingCycleMonths: entitlement.billingCycleMonths,
        seatCount: entitlement.seatCount || entitlement.desiredSeats,
        extraSeats: entitlement.extraSeats || 0,
        setupBrandLogo: isCreatingWorkspace,
      });
      return;
    }

    localStorage.setItem('token', data.token);
    if (isCreatingWorkspace) markBrandLogoSetupPending();
    await setSessionFromToken(data.token);
    navigate('/dashboard');
  };

  const handleSignIn = async (kit) => {
    const nextEmail = String(kit?.email ?? email).trim();
    const nextPassword = String(kit?.password ?? password);
    const nextRemember = kit ? Boolean(kit.remember) : remember;
    setEmail(nextEmail);
    setPassword(nextPassword);
    setRemember(nextRemember);
    if (emailOtpRequired && !emailVerifyToken) {
      setError('Verify your email with OTP first');
      return;
    }
    setError('');
    setLoading(true);
    try {
      if (nextRemember) localStorage.setItem(REMEMBER_KEY, nextEmail);
      else localStorage.removeItem(REMEMBER_KEY);
      await login({ email: nextEmail, password: nextPassword, companyName, emailVerifyToken });
      navigate('/dashboard');
    } catch (err) {
      const data = err.response?.data;
      if (data?.code === 'PAYMENT_REQUIRED' && data?.data?.paymentToken) {
        setPaymentSession({
          paymentToken: data.data.paymentToken,
          planDetails: data.data.planDetails,
        });
        setError('');
      } else {
        setError(data?.message || 'Invalid email or password');
      }
    } finally {
      setLoading(false);
    }
  };

  const syncSignUpFields = (kit) => {
    const nextName = String(kit?.name || name).trim();
    const nextEmail = String(kit?.email || email).trim();
    const nextPassword = String(kit?.password || password);
    setName(nextName);
    setEmail(nextEmail);
    setPassword(nextPassword);
    return { nextName, nextEmail, nextPassword };
  };

  const continueSignUp = (kit) => {
    const { nextName, nextEmail, nextPassword } = syncSignUpFields(kit);
    setError('');
    if (signupStep === 1) {
      if (!nextName) {
        setError('Enter your full name');
        return;
      }
      if (!nextEmail) {
        setError('Enter your work email');
        return;
      }
      if (emailOtpRequired && !emailVerifyToken) {
        setError('Verify your email with OTP first');
        return;
      }
      if (!checkPassword(nextPassword).valid) {
        setError('Password must meet all requirements below');
        return;
      }
      setSignupStep(2);
      return;
    }
    if (signupStep === 2) {
      if (!companyName.trim()) {
        setError(
          workspaceMode === 'join'
            ? 'Enter the existing workspace name'
            : 'Enter your company / workspace name'
        );
        return;
      }
      const phoneNorm = normalizePhoneInput(phone);
      if (!phoneNorm || phoneNorm.length !== 10) {
        setError('Enter a valid 10-digit mobile number');
        return;
      }
      setSignupStep(3);
    }
  };

  const handleRegister = async (kit) => {
    const { nextName, nextEmail, nextPassword } = syncSignUpFields(kit);
    if (emailOtpRequired && !emailVerifyToken) {
      setError('Verify your email with OTP first');
      return;
    }
    if (!companyName.trim()) {
      setError(
        workspaceMode === 'join'
          ? 'Enter the existing workspace name'
          : 'Enter your company / workspace name'
      );
      return;
    }
    const phoneNorm = normalizePhoneInput(phone);
    if (!phoneNorm || phoneNorm.length !== 10) {
      setError('Enter a valid 10-digit mobile number');
      return;
    }
    if (!checkPassword(nextPassword).valid) {
      setError('Password must meet all requirements below');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await completeRegister({ name: nextName, email: nextEmail, password: nextPassword });
    } catch (err) {
      const data = err.response?.data;
      if (data?.code === 'PAYMENT_REQUIRED' && data?.data?.paymentToken) {
        setPaymentSession({
          paymentToken: data.data.paymentToken,
          planDetails: data.data.planDetails,
          setupBrandLogo: workspaceMode === 'create',
        });
        setError('');
        return;
      }
      setError(data?.message || data?.errors?.[0] || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = () => {
    setError('');
    setForgotOpen(true);
  };

  const onPaymentSuccess = async (token) => {
    if (token) {
      if (paymentSession?.setupBrandLogo) markBrandLogoSetupPending();
      await setSessionFromToken(token);
      navigate('/dashboard');
    } else {
      setMode('signin');
      setPaymentSession(null);
      setError('');
      resetAllVerification();
    }
  };

  if (paymentSession) {
    return (
      <div className="auth-page min-h-screen min-h-[100dvh] flex flex-col lg:flex-row">
        <AuthFormPanel showBrandText={false}>
          <div className="auth-form-card">
            <p className="auth-form-kicker">Checkout</p>
            <h1 className="auth-form-title">Complete your plan</h1>
            <p className="auth-form-subtitle">One step to unlock your workspace.</p>
            <PaymentStep
              paymentToken={paymentSession.paymentToken}
              planDetails={paymentSession.planDetails}
              modules={paymentSession.modules}
              tier={paymentSession.tier}
              billingCycleMonths={paymentSession.billingCycleMonths}
              seatCount={paymentSession.seatCount}
              extraSeats={paymentSession.extraSeats}
              onSuccess={onPaymentSuccess}
              onError={setError}
            />
            {error && <div className="auth-form-error mt-4">{error}</div>}
          </div>
        </AuthFormPanel>
        <AuthMarketingPanel onGetStarted={() => setMode('register')} />
      </div>
    );
  }

  const renderOtp = (showLabel = true) =>
    emailOtpRequired ? (
      <div className="lq-extra">
        {showLabel ? <label className="auth-label">Email verification</label> : null}
        <InlineEmailOtp
          email={email}
          verified={Boolean(emailVerifyToken)}
          maskedEmail={maskedEmail}
          loading={loading}
          otpSent={emailOtpSent}
          onRequestOtp={sendEmailOtp}
          onVerify={verifyEmailOtp}
          onResend={sendEmailOtp}
          onCancel={resetEmailVerification}
        />
        {emailVerifyToken && (
          <button type="button" className="lq-link" onClick={resetEmailVerification}>
            Change email
          </button>
        )}
      </div>
    ) : null;

  return (
    <div style={{ fontFamily: 'Poppins, sans-serif' }}>
      <MarketingSEO {...PAGE_SEO.login} />
      <LiquidAuth
        initialMode={initialKitMode}
        onSignIn={handleSignIn}
        onSignUp={handleRegister}
        onForgotPassword={handleForgotPassword}
        forgotOpen={forgotOpen}
        signInForgot={
          <ForgotPasswordPanel
            initialEmail={email || kitEmailValue('in')}
            onBack={() => {
              setForgotOpen(false);
              setError('');
            }}
          />
        }
        error={error || null}
        loading={loading}
        signInExtra={
          <div className="lq-extra">
            {renderOtp(false)}
            <div className="auth-field">
              <input
                id="companyName"
                className="auth-input"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Optional if you have one workspace"
                aria-label="Workspace name"
                autoComplete="organization"
              />
            </div>
          </div>
        }
        signInFooter={<OAuthButtons providers={oauthProviders} disabled={loading} />}
        signUpExtra={renderOtp()}
        signUpAfterPassword={password ? <PasswordStrengthMeter password={password} /> : null}
        signUpStep={signupStep}
        signUpHeading={
          workspaceMode === 'join' && signupStep === 2
            ? 'Join workspace'
            : workspaceMode === 'join' && signupStep === 3
              ? 'Review workspace'
              : undefined
        }
        signUpSubheading={
          workspaceMode === 'join' && signupStep === 2
            ? 'Enter the workspace name, mobile number, and your role.'
            : workspaceMode === 'join' && signupStep === 3
              ? 'Confirm the workspace, then continue to onboarding.'
              : undefined
        }
        signUpMobileText={
          workspaceMode === 'join' && signupStep >= 2
            ? 'Confirm the workspace, then continue to onboarding.'
            : undefined
        }
        onSignUpContinue={continueSignUp}
        onSignUpBack={() => {
          setError('');
          setSignupStep((step) => Math.max(1, step - 1));
        }}
        signUpMiddle={
          <div className="lq-extra">
            <div className="auth-workspace-tabs" role="tablist" aria-label="Workspace option">
              <button
                type="button"
                role="tab"
                aria-selected={workspaceMode === 'create'}
                className={`auth-workspace-tab ${workspaceMode === 'create' ? 'auth-workspace-tab--active' : ''}`}
                onClick={() => {
                  setWorkspaceMode('create');
                  setError('');
                }}
              >
                Create new workspace
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={workspaceMode === 'join'}
                className={`auth-workspace-tab ${workspaceMode === 'join' ? 'auth-workspace-tab--active' : ''}`}
                onClick={() => {
                  setWorkspaceMode('join');
                  setError('');
                }}
              >
                Join existing workspace
              </button>
            </div>

            <div className="auth-field">
              <label className="auth-label">
                {workspaceMode === 'join' ? 'Existing workspace name' : 'Company / workspace name'}
              </label>
              <input
                className="auth-input"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                required
                placeholder={
                  workspaceMode === 'join'
                    ? 'Exact name given by your admin'
                    : 'Your business / workspace name'
                }
              />
            </div>

            <div className="auth-field">
              <label className="auth-label">Mobile number</label>
              <input
                className="auth-input"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile (contact only)"
                required
              />
            </div>

            {workspaceMode === 'create' && (
              <ModuleEntitlementPicker
                section="team"
                value={entitlement}
                onChange={(next) => {
                  setEntitlement(next);
                  setSelectedPlan(next.tier);
                }}
              />
            )}

            {workspaceMode === 'join' && (
              <div className="auth-field">
                <label className="auth-label">Your role on this workspace</label>
                <select
                  className="auth-input auth-select"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  required
                >
                  <option value="SALES_EMPLOYEE">Sales Employee</option>
                  <option value="MANAGER">Manager</option>
                </select>
              </div>
            )}
          </div>
        }
        signUpFinal={
          workspaceMode === 'create' ? (
            <div className="lq-extra">
              <ModuleEntitlementPicker
                section="plan"
                value={entitlement}
                onChange={(next) => {
                  setEntitlement(next);
                  setSelectedPlan(next.tier);
                }}
              />
            </div>
          ) : (
            <div className="lq-extra lq-join-review">
              <p className="plan-summary__eyebrow">Selected workspace</p>
              <h3>{companyName || 'Existing workspace'}</h3>
              <p>
                {role === 'MANAGER' ? 'Manager' : 'Sales Employee'} · {phone || 'Mobile pending'}
              </p>
              <p>No new plan to buy. You will join the workspace your admin already set up.</p>
            </div>
          )
        }
      />
    </div>
  );
}
