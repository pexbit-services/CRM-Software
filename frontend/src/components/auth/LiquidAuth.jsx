/**
 * Pexbit CRM - Liquid Auth (Sign in <-> Create account)
 * UI only. No auth logic lives here: pass your existing handlers via onSignIn / onSignUp.
 * No external libraries (only React). Logo is read from /public/pexbit-logo-cropped.png by default.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Bubbles from './Bubbles';
import './liquid-auth.css';

const H = 600;
const R = (x, w) => `C${x + w} ${H * 0.33} ${x - w} ${H * 0.66} ${x} ${H}`;
const L = (x, w) => `C${x - w} ${H * 0.66} ${x + w} ${H * 0.33} ${x} 0`;
const pathD = (l, r, wl, wr) => `M${l} 0 L${r} 0 ${R(r, wr)} L${l} ${H} ${L(l, wl)}Z`;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const rest = (m) => (m === 'in' ? pathD(-400, 520, 0, -90) : pathD(480, 1400, 90, 0));
const isMobile = () => typeof window !== 'undefined' && window.innerWidth <= 760;
const mobilePath = (y, a) => `M0 0 L1000 0 L1000 ${y} C660 ${y + a} 340 ${y - a} 0 ${y} Z`;
const MOBILE_REST_Y = 236;
const MOBILE_REST_A = 34;
const mobileRest = () => mobilePath(MOBILE_REST_Y, MOBILE_REST_A);

const Icon = {
  mail: (
    <svg viewBox="0 0 24 24">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  ),
  lock: (
    <svg viewBox="0 0 24 24">
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  ),
  user: (
    <svg viewBox="0 0 24 24">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  ),
};

export default function LiquidAuth({
  logoSrc = '/pexbit-logo-cropped.png',
  initialMode = 'in',
  onSignIn,
  onSignUp,
  onForgotPassword,
  forgotOpen = false,
  signInForgot = null,
  error,
  loading,
  signInExtra,
  signInFooter,
  signUpExtra,
  signUpAfterPassword,
  signUpBeforeSubmit,
  signUpStep = 1,
  onSignUpContinue,
  onSignUpBack,
  signUpMiddle,
  signUpFinal,
  signUpHeading,
  signUpSubheading,
  signUpMobileText,
}) {
  const [mode, setMode] = useState(initialMode);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const modeRef = useRef(initialMode);
  const cardRef = useRef(null);
  const pathRef = useRef(null);
  const raf = useRef(0);
  const timer = useRef(undefined);
  const liftedRef = useRef(false);
  const liftTimer = useRef(undefined);

  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      clearTimeout(timer.current);
      clearTimeout(liftTimer.current);
    },
    []
  );

  useEffect(() => {
    const form = cardRef.current?.querySelector('.lq-up');
    if (form) form.scrollTop = 0;
  }, [signUpStep]);

  useLayoutEffect(() => {
    const syncPath = () => {
      if (!pathRef.current || busyRef.current) return;
      const cardH = cardRef.current?.clientHeight || window.innerHeight;
      const focusY = Math.max(52, Math.round((74 / cardH) * 600));
      pathRef.current.setAttribute(
        'd',
        isMobile()
          ? liftedRef.current
            ? mobilePath(focusY, 14)
            : mobileRest()
          : rest(modeRef.current)
      );
    };
    syncPath();
    window.addEventListener('resize', syncPath);
    return () => window.removeEventListener('resize', syncPath);
  }, []);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return undefined;

    const fieldFocused = () => {
      const el = document.activeElement;
      return Boolean(
        el &&
        card.contains(el) &&
        (el instanceof HTMLInputElement ||
          el instanceof HTMLSelectElement ||
          el instanceof HTMLTextAreaElement)
      );
    };

    const paintLiftPath = () => {
      if (!pathRef.current || busyRef.current || !isMobile()) return;
      const cardH = card.clientHeight || window.innerHeight;
      const focusY = Math.max(52, Math.round((74 / cardH) * 600));
      pathRef.current.setAttribute('d', liftedRef.current ? mobilePath(focusY, 14) : mobileRest());
    };

    const setLifted = (next) => {
      if (!isMobile()) next = false;
      liftedRef.current = next;
      card.classList.toggle('lq-focus', next);
      if (!next) {
        card.style.height = '';
        card.style.transform = '';
      } else if (window.visualViewport) {
        card.style.height = `${Math.round(window.visualViewport.height)}px`;
      }
      paintLiftPath();
    };

    const revealField = (field) => {
      window.setTimeout(() => {
        if (!liftedRef.current || !(field instanceof HTMLElement)) return;
        field.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, 320);
    };

    const fieldFromEvent = (e) => {
      const t = e.target;
      if (
        t instanceof HTMLInputElement ||
        t instanceof HTMLSelectElement ||
        t instanceof HTMLTextAreaElement
      ) {
        return t;
      }
      return t instanceof Element ? t.closest('input, select, textarea') : null;
    };

    const liftForField = (field) => {
      if (!isMobile() || !field) return;
      clearTimeout(liftTimer.current);
      setLifted(true);
      revealField(field);
    };

    const onFocusIn = (e) => {
      liftForField(fieldFromEvent(e));
    };

    const onPointerDown = (e) => {
      liftForField(fieldFromEvent(e));
    };

    const releaseIfIdle = () => {
      clearTimeout(liftTimer.current);
      liftTimer.current = window.setTimeout(() => {
        if (!isMobile()) {
          setLifted(false);
          return;
        }
        if (fieldFocused()) return;
        const vv = window.visualViewport;
        const keyboardOpen = vv ? vv.height < window.innerHeight - 80 : false;
        if (keyboardOpen) return;
        setLifted(false);
      }, 140);
    };

    const onFocusOut = () => {
      releaseIfIdle();
    };

    const onPointerUp = (e) => {
      if (!liftedRef.current || fieldFromEvent(e)) return;
      releaseIfIdle();
    };

    const onViewport = () => {
      if (!isMobile()) {
        if (liftedRef.current) setLifted(false);
        return;
      }
      if (!liftedRef.current) return;
      const vv = window.visualViewport;
      if (vv) card.style.height = `${Math.round(vv.height)}px`;
      paintLiftPath();
      if (!fieldFocused() && vv && vv.height >= window.innerHeight - 80) setLifted(false);
    };

    card.addEventListener('focusin', onFocusIn);
    card.addEventListener('focus', onFocusIn, true);
    card.addEventListener('pointerdown', onPointerDown);
    card.addEventListener('touchstart', onPointerDown, { passive: true });
    card.addEventListener('focusout', onFocusOut);
    document.addEventListener('focusout', onFocusOut);
    card.addEventListener('pointerup', onPointerUp);
    window.addEventListener('resize', onViewport);
    window.visualViewport?.addEventListener('resize', onViewport);
    window.visualViewport?.addEventListener('scroll', onViewport);
    return () => {
      card.removeEventListener('focusin', onFocusIn);
      card.removeEventListener('focus', onFocusIn, true);
      card.removeEventListener('pointerdown', onPointerDown);
      card.removeEventListener('touchstart', onPointerDown);
      card.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('focusout', onFocusOut);
      card.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onViewport);
      window.visualViewport?.removeEventListener('resize', onViewport);
      window.visualViewport?.removeEventListener('scroll', onViewport);
      clearTimeout(liftTimer.current);
      card.classList.remove('lq-focus');
      card.style.height = '';
    };
  }, []);

  const burst = useCallback(() => {
    const card = cardRef.current;
    if (!card) return;
    const w = card.clientWidth,
      h = card.clientHeight;
    for (let i = 0; i < 22; i++) {
      const s = 14 + Math.random() * 46;
      const d = document.createElement('i');
      d.className = 'lq-pop';
      d.style.cssText = `width:${s}px;height:${s}px;left:${Math.random() * (w - s)}px;top:${h * 0.35 + Math.random() * h * 0.6}px;opacity:0`;
      card.appendChild(d);
      const dx = (Math.random() - 0.5) * 90;
      const anim = d.animate(
        [
          { opacity: 0, transform: 'translate(0,0) scale(.3)' },
          { opacity: 0.95, offset: 0.2 },
          {
            opacity: 0,
            transform: `translate(${dx}px,-${120 + Math.random() * 260}px) scale(1.15)`,
          },
        ],
        { duration: 800 + Math.random() * 500, delay: Math.random() * 350, easing: 'ease-out' }
      );
      anim.onfinish = () => d.remove();
    }
  }, []);

  const go = useCallback(
    (to) => {
      if (busyRef.current || modeRef.current === to) return;
      busyRef.current = true;
      setBusy(true);
      burst();
      const t0 = performance.now();
      const D = 950;
      const mobile = isMobile();
      const step = (n) => {
        const t = Math.min(1, (n - t0) / D);
        const p1 = ease(Math.min(1, t / 0.55));
        const p2 = ease(Math.max(0, (t - 0.35) / 0.65));
        if (mobile) {
          const y = MOBILE_REST_Y + (640 - MOBILE_REST_Y) * p1 - (640 - MOBILE_REST_Y) * p2;
          const a = MOBILE_REST_A + 52 * Math.sin(Math.PI * Math.min(1, (p1 + p2) / 2));
          pathRef.current?.setAttribute('d', mobilePath(y, a));
        } else {
          let l, r, wl, wr;
          if (to === 'up') {
            r = 520 + 880 * p1;
            wr = -90 * (1 - p1) + 170 * Math.sin(Math.PI * p1);
            l = -400 + 880 * p2;
            wl = 170 * Math.sin(Math.PI * p2) + 90 * p2;
          } else {
            l = 480 - 880 * p1;
            wl = 90 * (1 - p1) - 170 * Math.sin(Math.PI * p1);
            r = 1400 - 880 * p2;
            wr = -170 * Math.sin(Math.PI * p2) - 90 * p2;
          }
          pathRef.current?.setAttribute('d', pathD(l, r, wl, wr));
        }
        if (t < 1) raf.current = requestAnimationFrame(step);
        else {
          pathRef.current?.setAttribute('d', mobile ? mobileRest() : rest(to));
          busyRef.current = false;
          setBusy(false);
        }
      };
      raf.current = requestAnimationFrame(step);
      timer.current = setTimeout(() => {
        modeRef.current = to;
        setMode(to);
        cardRef.current?.querySelectorAll('.lq-form').forEach((form) => {
          form.scrollTop = 0;
        });
      }, 420);
    },
    [burst]
  );

  const submitIn = async (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    await onSignIn?.({
      email: String(f.get('email') || ''),
      password: String(f.get('password') || ''),
      remember: f.get('remember') === 'on',
    });
  };
  const readSignUp = () => ({
    name: document.getElementById('lq-n2')?.value || '',
    email: document.getElementById('lq-e2')?.value || '',
    password: document.getElementById('lq-p2')?.value || '',
  });
  const submitUp = async (e) => {
    e.preventDefault();
    if (signUpStep < 3) {
      onSignUpContinue?.(readSignUp());
      return;
    }
    await onSignUp?.(readSignUp());
  };
  const wizard = Boolean(onSignUpContinue);
  const stepTitle =
    signUpHeading ||
    (signUpStep === 2 ? 'Your team' : signUpStep === 3 ? 'Choose your plan' : 'Create account');
  const stepSub =
    signUpSubheading ||
    (signUpStep === 2
      ? 'Workspace, users, and what your floor needs.'
      : signUpStep === 3
        ? 'Select a plan, then continue to onboarding.'
        : 'Start your 10-day free trial. Pay per person.');

  const mhText =
    mode === 'up'
      ? signUpMobileText ||
        (signUpStep === 2
          ? 'Set users, workspace and the tools your floor needs.'
          : signUpStep === 3
            ? 'Select your plan, then continue to onboarding.'
            : '10-day free trial. Pay per person. Built for Indian sales floors.')
      : 'Leads, IVR calling, follow-ups and reports in one workspace.';

  return (
    <div className="lq-page">
      <main ref={cardRef} className={`lq-card${busy ? ' lq-busy' : ''}`} data-mode={mode}>
        {/* mobile header */}
        <div className="lq-mh">
          <Bubbles count={8} />
          <div className="lq-chip">
            <img src={logoSrc} alt="Pexbit" />
          </div>
          <p>{mhText}</p>
        </div>

        {/* liquid purple panel */}
        <svg
          className="lq-liquid"
          viewBox="0 0 1000 600"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="lq-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#C233FF" />
              <stop offset="1" stopColor="#6A00B0" />
            </linearGradient>
          </defs>
          <path ref={pathRef} d={rest(initialMode)} fill="url(#lq-g)" />
        </svg>

        {/* hero: sign in */}
        <section className="lq-side lq-hero lq-wb">
          <Bubbles count={9} bigSide="left" />
          <div className="lq-chip">
            <img src={logoSrc} alt="Pexbit" />
          </div>
          <h2>Welcome back</h2>
          <small>Your sales floor, in one place</small>
          <p>Pick up your leads, IVR calls and follow-ups right where you left off.</p>
          <div className="lq-tags">
            <span>Lead Pipeline</span>
            <span>IVR Click-to-Call</span>
            <span>Follow-ups</span>
            <span>Team Reports</span>
          </div>
        </section>

        {/* hero: sign up */}
        <section className="lq-side lq-hero lq-hi">
          <Bubbles count={9} bigSide="right" />
          <div className="lq-chip">
            <img src={logoSrc} alt="Pexbit" />
          </div>
          <h2>Hello, friend</h2>
          <small>Start your 10-day free trial</small>
          <p>
            Manage leads, click-to-call with IVR, never miss a follow-up. Built for Indian sales
            floors, pay per person.
          </p>
          <div className="lq-tags">
            <span>10-day free trial</span>
            <span>Pay per person</span>
            <span>Call Recording</span>
            <span>Pex AI</span>
          </div>
        </section>

        {/* form: sign in */}
        <section className="lq-side lq-form lq-in" aria-hidden={mode !== 'in'}>
          <img className="lq-flogo" src={logoSrc} alt="Pexbit" />
          {forgotOpen ? (
            signInForgot
          ) : (
            <>
              <h1>Sign in</h1>
              <p className="lq-sub">Welcome back. Sign in to your Pexbit CRM workspace.</p>
              <form onSubmit={submitIn} autoComplete="on">
                <label htmlFor="lq-e1">Email</label>
                <div className="lq-f">
                  {Icon.mail}
                  <input
                    id="lq-e1"
                    name="email"
                    type="email"
                    placeholder="you@company.com"
                    autoComplete="email"
                    required
                  />
                </div>
                {signInExtra}
                <label htmlFor="lq-p1">Password</label>
                <div className="lq-f">
                  {Icon.lock}
                  <input
                    id="lq-p1"
                    name="password"
                    type="password"
                    placeholder="••••••••"
                    autoComplete="current-password"
                    required
                  />
                </div>
                <div className="lq-row">
                  <label>
                    <input type="checkbox" name="remember" /> Remember me
                  </label>
                  <button type="button" className="lq-link" onClick={onForgotPassword}>
                    Forgot password?
                  </button>
                </div>
                <button className="lq-btn" type="submit" disabled={loading}>
                  {loading ? 'Please wait…' : 'Sign in'}
                </button>
                {mode === 'in' && error ? (
                  <div className="lq-err" role="alert">
                    {error}
                  </div>
                ) : null}
              </form>
              {signInFooter}
              <p className="lq-sw">
                New to Pexbit CRM?{' '}
                <button type="button" className="lq-link" onClick={() => go('up')}>
                  Create account
                </button>
              </p>
            </>
          )}
        </section>

        {/* form: sign up */}
        <section className="lq-side lq-form lq-up" aria-hidden={mode !== 'up'}>
          <img className="lq-flogo" src={logoSrc} alt="Pexbit" />
          {wizard ? (
            <div className="lq-steps" aria-label={`Step ${signUpStep} of 3`}>
              {[1, 2, 3].map((n) => (
                <span key={n} className={n <= signUpStep ? 'on' : ''} />
              ))}
              <em>Step {signUpStep} of 3</em>
            </div>
          ) : null}
          <div
            key={wizard ? `head-${signUpStep}` : 'up'}
            className={wizard ? `lq-step lq-step-${signUpStep}` : undefined}
          >
            <h1>{wizard ? stepTitle : 'Create account'}</h1>
            <p className="lq-sub">
              {wizard ? stepSub : 'Start your 10-day free trial. Pay per person.'}
            </p>
          </div>
          <form onSubmit={submitUp} autoComplete="on">
            <div hidden={wizard && signUpStep !== 1}>
              <label htmlFor="lq-n2">Full name</label>
              <div className="lq-f">
                {Icon.user}
                <input
                  id="lq-n2"
                  name="name"
                  placeholder="Your name"
                  autoComplete="name"
                  required={signUpStep === 1}
                />
              </div>
              <label htmlFor="lq-e2">Work email</label>
              <div className="lq-f">
                {Icon.mail}
                <input
                  id="lq-e2"
                  name="email"
                  type="email"
                  placeholder="you@company.com"
                  autoComplete="email"
                  required={signUpStep === 1}
                />
              </div>
              {signUpExtra}
              <label htmlFor="lq-p2">Password</label>
              <div className="lq-f">
                {Icon.lock}
                <input
                  id="lq-p2"
                  name="password"
                  type="password"
                  placeholder="6–12 characters"
                  autoComplete="new-password"
                  minLength={6}
                  maxLength={12}
                  required={signUpStep === 1}
                />
              </div>
              {signUpAfterPassword}
            </div>
            {wizard && signUpStep === 2 ? (
              <div key="signup-step-2" className="lq-step lq-step-2">
                {signUpMiddle}
              </div>
            ) : null}
            {wizard && signUpStep === 3 ? (
              <div key="signup-step-3" className="lq-step lq-step-3">
                {signUpFinal}
              </div>
            ) : null}
            {!wizard ? signUpBeforeSubmit : null}
            <div className="lq-step-actions">
              {wizard && signUpStep > 1 ? (
                <button
                  className="lq-btn lq-btn-ghost"
                  type="button"
                  onClick={onSignUpBack}
                  disabled={loading}
                >
                  Back
                </button>
              ) : null}
              <button className="lq-btn" type="submit" disabled={loading}>
                {loading
                  ? 'Please wait…'
                  : wizard && signUpStep < 3
                    ? 'Continue'
                    : wizard
                      ? 'Continue to Onboarding'
                      : 'Create account'}
              </button>
            </div>
            {mode === 'up' && error ? (
              <div className="lq-err" role="alert">
                {error}
              </div>
            ) : null}
          </form>
          <p className="lq-sw">
            Already have an account?{' '}
            <button type="button" className="lq-link" onClick={() => go('in')}>
              Sign in
            </button>
          </p>
        </section>
      </main>
    </div>
  );
}
