import React, { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import * as auth from '@/auth/auth';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { validateEmail } from '@/services/validators';
import { useAppState } from '@/state/AppStateContext';
import { useRouter } from '@/state/RouterContext';

type AuthView = 'login' | 'register' | 'forgot' | 'reset';

export function AuthPage({ view }: { view: AuthView }) {
  const { navigate, query } = useRouter();
  const { session, showToast } = useAppState();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isExpiredLink =
    view === 'reset' &&
    (query.get('expired') === '1' || query.get('error') === 'expired');

  useEffect(() => {
    setError(null);
    setSuccessBanner(null);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirm(false);
  }, [view]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const emailErr = validateEmail(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await auth.signIn(email, password);
      if (res.error) {
        setError(res.error);
        return;
      }
      showToast('success', 'Welcome back!');
      navigate('#/dashboard');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessBanner(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    const emailErr = validateEmail(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter them.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await auth.signUp({
        fullName,
        email,
        password,
      });
      if (res.error) {
        setError(res.error);
        return;
      }
      if (res.requiresEmailConfirmation) {
        setSuccessBanner(
          `Confirmation email sent to ${email.trim()}. Check your inbox to activate your account.`,
        );
        return;
      }
      showToast('success', 'Account created', 'Welcome to Gradi!');
      navigate('#/dashboard');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const emailErr = validateEmail(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    setSubmitting(true);
    try {
      const res = await auth.sendPasswordReset(email);
      if (res.error) {
        setError(res.error);
        return;
      }
      setSuccessBanner(
        `If an account exists for ${email.trim()}, we've sent password reset instructions.`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (isExpiredLink) {
      setError(
        'This password reset link has expired. Request a fresh link to set a new password.',
      );
      return;
    }
    if (password.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await auth.updatePassword(password);
      if (res.error) {
        setError(res.error);
        return;
      }
      showToast('success', 'Password updated');
      navigate(session ? '#/dashboard' : '#/login');
    } finally {
      setSubmitting(false);
    }
  };

  const isAccountView = view === 'login' || view === 'register';

  return (
    <div className="min-h-screen bg-[#07080A] text-white flex items-center justify-center px-4 py-8 sm:px-6 relative overflow-hidden">
      <div
        className="pointer-events-none absolute -top-40 left-[18%] h-[420px] w-[420px] rounded-full bg-[#5CD8B4]/10 blur-[130px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-48 right-[8%] h-[400px] w-[400px] rounded-full bg-[#FBBF24]/[0.06] blur-[130px]"
        aria-hidden="true"
      />

      <main className={`relative z-10 grid w-full items-center gap-8 lg:gap-16 ${isAccountView ? 'max-w-5xl lg:grid-cols-[minmax(0,1fr)_440px]' : 'max-w-md'}`}>
        {isAccountView && (
          <section className="hidden lg:block">
            <BrandLogo size="lg" />
            <p className="mt-14 text-sm font-semibold tracking-wide text-[#5CD8B4]">YOUR SEMESTER, MADE CLEARER</p>
            <h2 className="mt-4 max-w-lg text-5xl font-semibold leading-[1.12] tracking-tight text-white">
              {view === 'login' ? 'Stay on top of school, one score at a time.' : 'A fresh start for a clearer semester.'}
            </h2>
            <p className="mt-5 max-w-md text-base leading-7 text-[#A1A1AA]">
              Keep your subjects and scores together, see how you’re doing, and plan what you need next.
            </p>

            <div className="mt-10 max-w-lg space-y-3" aria-label="What you can do with Gradi">
              {[
                { number: '01', title: 'Track scores', detail: 'Keep every result together' },
                { number: '02', title: 'See progress', detail: 'Know where you stand' },
                { number: '03', title: 'Plan ahead', detail: 'Set a goal that feels doable' },
              ].map((item) => (
                <div key={item.title} className="flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5CD8B4]/15 text-sm font-semibold text-[#5CD8B4]">{item.number}</span>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                    <p className="mt-0.5 text-xs text-[#A1A1AA]">{item.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="w-full max-w-md justify-self-center">
          <div className={`mb-5 flex justify-center ${isAccountView ? 'lg:hidden' : ''}`}>
            <BrandLogo size="lg" />
          </div>

          {isAccountView && (
            <div className="mx-auto mb-5 max-w-md text-center lg:hidden">
              <p className="text-xs font-semibold tracking-[0.16em] text-[#5CD8B4]">YOUR SEMESTER, MADE CLEARER</p>
              <p className="mt-2 text-lg font-semibold tracking-tight text-white">
                {view === 'login' ? 'Pick up where you left off.' : 'Your next semester starts here.'}
              </p>
              <p className="mt-1 text-sm text-[#A1A1AA]">
                {view === 'login' ? 'Your subjects, scores, and goals are ready.' : 'Keep your subjects and scores together from day one.'}
              </p>
            </div>
          )}

          <div className="rounded-[24px] gradi-card p-6 sm:p-8 shadow-2xl shadow-black/30">
          {view === 'login' && (
            <>
              <div className="mb-6">
                <h1 className="text-xl font-semibold text-white">
                  Welcome back
                </h1>
                <p className="text-sm text-[#A1A1AA] mt-1">
                  Pick up where you left off.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="mb-4 rounded-xl bg-[#F87171]/12 border border-[#F87171]/35 p-3 flex items-start gap-2.5 text-xs sm:text-sm text-[#FCA5A5]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#F87171]" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
                  >
                    Email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@school.edu"
                    className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="login-password"
                      className="block text-sm font-medium text-[#A1A1AA]"
                    >
                      Password
                    </label>
                    <a
                      href="#/forgot-password"
                      onClick={(e) => {
                        e.preventDefault();
                        navigate('#/forgot-password');
                      }}
                      className="text-xs font-medium text-[#5CD8B4] hover:text-[#78E6C6]"
                    >
                      Forgot password?
                    </a>
                  </div>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] pl-3.5 pr-11 text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#71717A] hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[44px] rounded-xl bg-[#5CD8B4] hover:bg-[#78E6C6] text-[#07080A] text-sm font-semibold transition-colors duration-150 disabled:opacity-50"
                >
                  {submitting ? 'Signing in…' : 'Sign in'}
                </button>
              </form>

              <div className="mt-4 pt-4 border-t border-[#26262C]">
                <p className="text-center text-sm text-[#A1A1AA]">
                  New to Gradi?{' '}
                  <a
                    href="#/register"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('#/register');
                    }}
                    className="font-semibold text-[#5CD8B4] hover:text-[#78E6C6]"
                  >
                    Create an account
                  </a>
                </p>
              </div>
            </>
          )}

          {view === 'register' && (
            <>
              <div className="mb-6">
                <h1 className="text-xl font-semibold text-white">
                  Create your account
                </h1>
                <p className="text-sm text-[#A1A1AA] mt-1">
                  Start tracking your subjects and scores.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="mb-4 rounded-xl bg-[#F87171]/12 border border-[#F87171]/35 p-3 flex items-start gap-2.5 text-xs sm:text-sm text-[#FCA5A5]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#F87171]" />
                  <span>{error}</span>
                </div>
              )}

              {successBanner && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mb-4 rounded-xl bg-[#5CD8B4]/12 border border-[#5CD8B4]/30 p-3 flex items-start gap-2.5 text-xs sm:text-sm text-[#5CD8B4]"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{successBanner}</span>
                </div>
              )}

              <form onSubmit={handleRegister} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="reg-name"
                    className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
                  >
                    Full name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Maya Santos"
                    className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
                  >
                    Email
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@school.edu"
                    className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-password"
                    className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
                  >
                    Password <span className="text-[#71717A]">(min 8 characters)</span>
                  </label>
                  <div className="relative">
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] pl-3.5 pr-11 text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#71717A] hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-confirm"
                    className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
                  >
                    Confirm password
                  </label>
                  <div className="relative">
                    <input
                      id="reg-confirm"
                      type={showConfirm ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] pl-3.5 pr-11 text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((s) => !s)}
                      aria-label={
                        showConfirm ? 'Hide confirm password' : 'Show confirm password'
                      }
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#71717A] hover:text-white"
                    >
                      {showConfirm ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[44px] rounded-xl bg-[#5CD8B4] hover:bg-[#78E6C6] text-[#07080A] text-sm font-semibold transition-colors duration-150 disabled:opacity-50"
                >
                  {submitting ? 'Creating account…' : 'Create account'}
                </button>
              </form>

              <p className="mt-5 text-center text-sm text-[#A1A1AA]">
                Already have an account?{' '}
                <a
                  href="#/login"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('#/login');
                  }}
                  className="font-semibold text-[#5CD8B4] hover:text-[#78E6C6]"
                >
                  Sign in
                </a>
              </p>
            </>
          )}

          {view === 'forgot' && (
            <>
              <div className="mb-6">
                <h1 className="text-xl font-semibold text-white">
                  Reset your password
                </h1>
                <p className="text-sm text-[#A1A1AA] mt-1">
                  Enter your email and we’ll send a reset link.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="mb-4 rounded-xl bg-[#F87171]/12 border border-[#F87171]/35 p-3 flex items-start gap-2.5 text-xs sm:text-sm text-[#FCA5A5]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#F87171]" />
                  <span>{error}</span>
                </div>
              )}

              {successBanner && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mb-4 rounded-xl bg-[#5CD8B4]/12 border border-[#5CD8B4]/30 p-3.5 text-xs sm:text-sm text-[#5CD8B4]"
                >
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{successBanner}</span>
                  </div>
                </div>
              )}

              <form onSubmit={handleForgot} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="forgot-email"
                    className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
                  >
                    Email
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[44px] rounded-xl bg-[#5CD8B4] hover:bg-[#78E6C6] text-[#07080A] text-sm font-semibold transition-colors duration-150 disabled:opacity-50"
                >
                  {submitting ? 'Sending…' : 'Send reset link'}
                </button>
              </form>

              <div className="mt-5 text-center">
                <a
                  href="#/login"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('#/login');
                  }}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A1A1AA] hover:text-white"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to sign in</span>
                </a>
              </div>
            </>
          )}

          {view === 'reset' && (
            <>
              <div className="mb-6">
                <h1 className="text-xl font-semibold text-white">
                  Set a new password
                </h1>
                <p className="text-sm text-[#A1A1AA] mt-1">
                  Choose a strong password of at least 8 characters.
                </p>
              </div>

              {(isExpiredLink || error) && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="mb-4 rounded-xl bg-[#F87171]/12 border border-[#F87171]/35 p-3 space-y-2 text-xs sm:text-sm text-[#FCA5A5]"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#F87171]" />
                    <span>
                      {error ??
                        'This password reset link has expired or is no longer valid.'}
                    </span>
                  </div>
                  {isExpiredLink && (
                    <a
                      href="#/forgot-password"
                      onClick={(e) => {
                        e.preventDefault();
                        navigate('#/forgot-password');
                      }}
                      className="inline-block pl-6 text-xs font-semibold text-white underline"
                    >
                      Request a new reset link
                    </a>
                  )}
                </div>
              )}

              <form onSubmit={handleReset} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="reset-pass"
                    className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
                  >
                    New password
                  </label>
                  <input
                    id="reset-pass"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-[#5CD8B4]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reset-confirm"
                    className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
                  >
                    Confirm new password
                  </label>
                  <input
                    id="reset-confirm"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-[#5CD8B4]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || isExpiredLink}
                  className="w-full min-h-[44px] rounded-xl bg-[#5CD8B4] hover:bg-[#78E6C6] text-[#07080A] text-sm font-semibold transition-colors duration-150 disabled:opacity-50"
                >
                  {submitting ? 'Saving…' : 'Save new password'}
                </button>
              </form>

              <div className="mt-5 text-center">
                <a
                  href="#/login"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('#/login');
                  }}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A1A1AA] hover:text-white"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to sign in</span>
                </a>
              </div>
            </>
          )}
          </div>
        </section>
      </main>
    </div>
  );
}
