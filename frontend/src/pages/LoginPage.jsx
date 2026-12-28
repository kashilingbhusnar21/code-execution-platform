import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { api } from '../services/api';

const isValidEmail = (value) => /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test((value || '').trim());

const evaluatePasswordRules = (pw) => ({
  minLength: pw.length >= 6 && pw.length <= 72,
  hasLetter: /[A-Za-z]/.test(pw),
  hasNumOrSpecial: /[0-9]|[^A-Za-z0-9\s]/.test(pw),
});

const extractErrorMessage = (err) => {
  const data = err?.response?.data;
  if (typeof data === 'string' && data.trim()) return data;
  if (data?.message) return data.message;
  return 'Authentication failed';
};

const PasswordRuleList = ({ password }) => {
  const rules = evaluatePasswordRules(password);
  const items = [
    { ok: rules.minLength, text: 'At least 6 characters (max 72)' },
    { ok: rules.hasLetter, text: 'Contains at least one letter (A–Z / a–z)' },
    { ok: rules.hasNumOrSpecial, text: 'Contains a number (0–9) or special character (!@#$...)' },
  ];
  return (
    <ul className="mt-2 space-y-1 text-xs">
      {items.map((item) => (
        <li
          key={item.text}
          className={`flex items-center gap-1.5 ${item.ok ? 'text-emerald-300' : 'text-slate-400'}`}
        >
          <span className="font-bold">{item.ok ? '✓' : '○'}</span>
          <span>{item.text}</span>
        </li>
      ))}
    </ul>
  );
};

const EyeToggle = ({ shown, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-slate-200"
    aria-label={shown ? 'Hide password' : 'Show password'}
  >
    {shown ? 'Hide' : 'Show'}
  </button>
);

const parseAuthMode = (search) => {
  const param = new URLSearchParams(search).get('mode')?.toLowerCase();
  return param === 'register' || param === 'signup' ? 'register' : 'login';
};

const LoginPage = ({ onAuthSuccess }) => {
  const navigate = useNavigate();
  const location = useLocation();

  // login | register | forgot
  const [mode, setMode] = useState(() => parseAuthMode(location.search));
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Signup OTP state (step 1: details, step 2: verify 6-digit OTP)
  const [signupStep, setSignupStep] = useState(1);
  const [signupOtp, setSignupOtp] = useState('');
  const [devSignupCode, setDevSignupCode] = useState('');

  // Forgot/reset password state
  const [resetStep, setResetStep] = useState(1);
  const [resetCode, setResetCode] = useState('');
  const [devResetCode, setDevResetCode] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const redirectTarget = location.state?.from?.pathname || '/home';
  const isGatedRedirect = Boolean(location.state?.from?.pathname);

  useEffect(() => {
    if (api.isAuthenticated()) {
      navigate(redirectTarget, { replace: true });
    }
  }, [navigate, redirectTarget]);

  useEffect(() => {
    const requested = parseAuthMode(location.search);
    if (requested !== mode && mode !== 'forgot') {
      setMode(requested);
      setError('');
      setInfoMessage('');
      setPassword('');
      setConfirmPassword('');
      setSignupStep(1);
      setSignupOtp('');
      setDevSignupCode('');
      setShowPassword(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setInfoMessage('');
    setPassword('');
    setConfirmPassword('');
    setSignupStep(1);
    setSignupOtp('');
    setDevSignupCode('');
    setResetStep(1);
    setResetCode('');
    setDevResetCode('');
    setShowPassword(false);
    if (nextMode === 'register' || nextMode === 'login') {
      const targetSearch = nextMode === 'register' ? '?mode=register' : '';
      if (location.search !== targetSearch) {
        navigate(`/login${targetSearch}`, { replace: true, state: location.state });
      }
    }
  };

  const validateNewPassword = (pw, confirm) => {
    const r = evaluatePasswordRules(pw);
    if (!r.minLength) return 'Password must be between 6 and 72 characters.';
    if (!r.hasLetter || !r.hasNumOrSpecial) {
      return 'Password must contain at least one letter and one number or special character.';
    }
    if (pw !== confirm) return 'Passwords do not match.';
    return '';
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setLoading(true);
    try {
      const response = await api.login(email, password);
      api.saveAuth(response.token, {
        userId: response.userId,
        username: response.username,
        email: response.email,
        role: response.role || 'USER',
      });
      if (typeof onAuthSuccess === 'function') {
        onAuthSuccess();
      }
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSendSignupOtp = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setDevSignupCode('');

    if (username.trim().length < 2) {
      setError('Username must be at least 2 characters.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    const pwError = validateNewPassword(password, confirmPassword);
    if (pwError) {
      setError(pwError);
      return;
    }

    setLoading(true);
    try {
      const res = await api.sendRegistrationOtp(username.trim(), email.trim(), password, confirmPassword);
      setInfoMessage(res?.message || 'A 6-digit verification code has been sent to your email inbox.');
      if (res?.devResetCode) {
        setDevSignupCode(res.devResetCode);
      }
      setSignupStep(2);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySignupOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(signupOtp.trim())) {
      setError('Please enter the 6-digit OTP from your email inbox.');
      return;
    }
    setLoading(true);
    try {
      const response = await api.register(
        username.trim(),
        email.trim(),
        password,
        confirmPassword,
        signupOtp.trim()
      );
      api.saveAuth(response.token, {
        userId: response.userId,
        username: response.username,
        email: response.email,
        role: response.role || 'USER',
      });
      if (typeof onAuthSuccess === 'function') {
        onAuthSuccess();
      }
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleRequestResetCode = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setDevResetCode('');
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.forgotPassword(email.trim());
      setInfoMessage(res?.message || 'If an account exists for this email, a 6-digit reset code has been sent to your email inbox.');
      if (res?.devResetCode) {
        setDevResetCode(res.devResetCode);
      }
      setResetStep(2);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(resetCode.trim())) {
      setError('Please enter the 6-digit reset code.');
      return;
    }
    const pwError = validateNewPassword(password, confirmPassword);
    if (pwError) {
      setError(pwError);
      return;
    }
    setLoading(true);
    try {
      const res = await api.resetPassword(email.trim(), resetCode.trim(), password, confirmPassword);
      switchMode('login');
      setInfoMessage(res?.message || 'Password updated successfully. You can now sign in.');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const heading =
    mode === 'login'
      ? 'Welcome back! Please login to continue.'
      : mode === 'register'
      ? signupStep === 1
        ? 'Create your account to start coding.'
        : 'Verify your email inbox.'
      : 'Reset your password securely.';

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#111c33] text-slate-100">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(56,189,248,0.14),transparent_32%),radial-gradient(circle_at_top_right,rgba(251,146,60,0.12),transparent_30%),linear-gradient(to_bottom,rgba(22,35,61,0.96),rgba(15,23,42,0.98))]" />

      <div className="relative flex min-h-screen items-center justify-center px-4 py-8">
        <div className="w-full max-w-md rounded-[28px] border border-slate-600/60 bg-[#1e293b]/95 p-6 shadow-2xl shadow-black/25 backdrop-blur-xl sm:p-8">
          <div className="mb-6">
            <div className="flex items-center justify-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-orange-500/25 bg-orange-500/10 text-orange-400 shadow-lg shadow-orange-500/10">
                <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M12 3l7.5 4.3v8.4L12 20l-7.5-4.3V7.3L12 3z" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M12 7l3.5 2v4L12 15l-3.5-2V9L12 7z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div>
                <h1 className="text-[28px] font-semibold tracking-tight text-orange-400">CodeArena</h1>
                <p className="text-xs font-medium text-cyan-400/90 tracking-wide">
                  Built by Kashiling Bhusnar
                </p>
              </div>
            </div>

            <div className="mt-6 text-center">
              <p className="text-[16px] font-medium text-slate-300">{heading}</p>
            </div>

            {mode !== 'forgot' && (
              <div
                className="mt-5 grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-700/80 bg-[#0f172a]/90 p-1"
                role="tablist"
                aria-label="Authentication mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => switchMode('login')}
                  className={`rounded-xl py-2.5 text-sm font-semibold transition-all ${
                    mode === 'login'
                      ? 'bg-gradient-to-r from-[#ffad33] to-[#ff7433] text-slate-950 shadow-md shadow-orange-500/20'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => switchMode('register')}
                  className={`rounded-xl py-2.5 text-sm font-semibold transition-all ${
                    mode === 'register'
                      ? 'bg-gradient-to-r from-sky-500 to-cyan-400 text-slate-950 shadow-md shadow-cyan-500/20'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Create Account
                </button>
              </div>
            )}
          </div>

          {isGatedRedirect && !infoMessage && mode !== 'forgot' && (
            <div className="mb-4 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-center text-xs text-sky-200 leading-relaxed">
              {mode === 'register'
                ? 'Create a free account to open problems, sheets, and mock tests. Already registered? Switch to Sign In.'
                : 'Sign in to continue to your selected page.'}
            </div>
          )}

          {infoMessage && (
            <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300 leading-relaxed">
              {infoMessage}
            </div>
          )}

          {devSignupCode && mode === 'register' && (
            <div className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-3 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                Local Dev OTP (Disabled in Production)
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-[0.25em] text-amber-100">
                {devSignupCode}
              </p>
            </div>
          )}

          {devResetCode && mode === 'forgot' && (
            <div className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-3 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                Local Dev Reset Code (Disabled in Production)
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-[0.25em] text-amber-100">
                {devResetCode}
              </p>
            </div>
          )}

          {/* LOGIN */}
          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-200">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  autoComplete="off"
                  spellCheck={false}
                  required
                  className="w-full rounded-xl border border-slate-600/80 bg-[#0f172a]/90 px-4 py-3 text-slate-100 outline-none transition-all placeholder:text-slate-400 focus:border-orange-500 focus:ring-1 focus:ring-orange-500/30"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="password" className="text-sm font-semibold text-slate-200">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    className="w-full rounded-xl border border-slate-600/80 bg-[#0f172a]/90 px-4 py-3 pr-14 text-slate-100 outline-none transition-all placeholder:text-slate-400 focus:border-orange-500 focus:ring-1 focus:ring-orange-500/30"
                  />
                  <EyeToggle shown={showPassword} onClick={() => setShowPassword((s) => !s)} />
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#ffad33] to-[#ff7433] px-4 py-3 font-semibold text-slate-950 shadow-lg shadow-orange-500/20 transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Processing...' : 'Sign In'}
              </button>

              <div className="pt-2 text-center text-sm text-slate-400">
                {"Don't have an account? "}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="font-semibold text-orange-400 transition-colors hover:text-orange-300"
                >
                  Create one
                </button>
              </div>
            </form>
          )}

          {/* REGISTER — STEP 1 */}
          {mode === 'register' && signupStep === 1 && (
            <form onSubmit={handleSendSignupOtp} className="space-y-4">
              <div>
                <label htmlFor="username" className="mb-2 block text-sm font-semibold text-slate-200">
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  minLength={2}
                  maxLength={40}
                  required
                  className="w-full rounded-xl border border-slate-600/80 bg-[#0f172a]/90 px-4 py-3 text-slate-100 outline-none transition-all placeholder:text-slate-400 focus:border-orange-500 focus:ring-1 focus:ring-orange-500/30"
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="mb-2 block text-sm font-semibold text-slate-200">
                  Email
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  autoComplete="off"
                  spellCheck={false}
                  required
                  className="w-full rounded-xl border border-slate-600/80 bg-[#0f172a]/90 px-4 py-3 text-slate-100 outline-none transition-all placeholder:text-slate-400 focus:border-orange-500 focus:ring-1 focus:ring-orange-500/30"
                />
              </div>

              <div>
                <label htmlFor="reg-password" className="mb-2 block text-sm font-semibold text-slate-200">
                  Create Password
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a new password"
                    required
                    className="w-full rounded-xl border border-slate-600/80 bg-[#0f172a]/90 px-4 py-3 pr-14 text-slate-100 outline-none transition-all placeholder:text-slate-400 focus:border-orange-500 focus:ring-1 focus:ring-orange-500/30"
                  />
                  <EyeToggle shown={showPassword} onClick={() => setShowPassword((s) => !s)} />
                </div>
                <p className="mt-1.5 text-[11px] text-cyan-300/90">
                  Use a separate password for CodeArena — not your email password.
                </p>
                <PasswordRuleList password={password} />
              </div>

              <div>
                <label htmlFor="confirmPassword" className="mb-2 block text-sm font-semibold text-slate-200">
                  Confirm Password
                </label>
                <input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                  required
                  className="w-full rounded-xl border border-slate-600/80 bg-[#0f172a]/90 px-4 py-3 text-slate-100 outline-none transition-all placeholder:text-slate-400 focus:border-orange-500 focus:ring-1 focus:ring-orange-500/30"
                />
                {confirmPassword.length > 0 && (
                  <p className={`mt-1.5 text-xs ${password === confirmPassword ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {password === confirmPassword ? '✓ Passwords match' : '✗ Passwords do not match'}
                  </p>
                )}
              </div>

              {error && (
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#ffad33] to-[#ff7433] px-4 py-3 font-semibold text-slate-950 shadow-lg shadow-orange-500/20 transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Sending OTP...' : 'Send OTP to Email'}
              </button>

              <div className="pt-2 text-center text-sm text-slate-400">
                {'Already have an account? '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-semibold text-orange-400 transition-colors hover:text-orange-300"
                >
                  Sign in
                </button>
              </div>
            </form>
          )}

          {/* REGISTER — STEP 2 (OTP VERIFICATION) */}
          {mode === 'register' && signupStep === 2 && (
            <form onSubmit={handleVerifySignupOtp} className="space-y-4">
              <div>
                <label htmlFor="signup-otp" className="mb-2 block text-sm font-semibold text-slate-200">
                  6-Digit Verification Code
                </label>
                <input
                  id="signup-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={signupOtp}
                  onChange={(e) => setSignupOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit OTP"
                  required
                  className="w-full rounded-xl border border-slate-600/80 bg-[#0f172a]/90 px-4 py-3 text-center font-mono text-lg tracking-[0.3em] text-slate-100 outline-none placeholder:text-slate-400 placeholder:text-sm placeholder:tracking-normal focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30"
                />
                <p className="mt-2 text-xs text-slate-400">
                  Sent to <span className="font-semibold text-slate-200">{email}</span>. Expires in 10 minutes.
                </p>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-4 py-3 font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition-all hover:brightness-110 disabled:opacity-60"
              >
                {loading ? 'Verifying...' : 'Verify & Create Account'}
              </button>

              <div className="flex items-center justify-between pt-1 text-xs text-slate-400">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleSendSignupOtp}
                  className="font-semibold text-cyan-400 hover:text-cyan-300 disabled:opacity-50"
                >
                  Resend OTP
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSignupStep(1);
                    setSignupOtp('');
                    setError('');
                    setInfoMessage('');
                  }}
                  className="font-semibold text-orange-400 hover:text-orange-300"
                >
                  Change details
                </button>
              </div>
            </form>
          )}

          {/* FORGOT PASSWORD — STEP 1 */}
          {mode === 'forgot' && resetStep === 1 && (
            <form onSubmit={handleRequestResetCode} className="space-y-4">
              <div>
                <label htmlFor="reset-email" className="mb-2 block text-sm font-semibold text-slate-200">
                  Registered Email
                </label>
                <input
                  id="reset-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your registered email"
                  autoComplete="off"
                  spellCheck={false}
                  required
                  className="w-full rounded-xl border border-slate-600/80 bg-[#0f172a]/90 px-4 py-3 text-slate-100 outline-none transition-all placeholder:text-slate-400 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30"
                />
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed">
                A 6-digit reset code will be sent privately to your registered email inbox (expires in 10 minutes, locks after 5 wrong guesses).
              </p>

              {error && (
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 px-4 py-3 font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition-all hover:brightness-110 disabled:opacity-60"
              >
                {loading ? 'Sending...' : 'Send Reset Code'}
              </button>

              <div className="pt-2 text-center text-sm text-slate-400">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-semibold text-orange-400 hover:text-orange-300"
                >
                  ← Back to Sign In
                </button>
              </div>
            </form>
          )}

          {/* FORGOT PASSWORD — STEP 2 */}
          {mode === 'forgot' && resetStep === 2 && (
            <form onSubmit={handleConfirmReset} className="space-y-4">
              <div>
                <label htmlFor="reset-code" className="mb-2 block text-sm font-semibold text-slate-200">
                  6-Digit Reset Code
                </label>
                <input
                  id="reset-code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit code"
                  required
                  className="w-full rounded-xl border border-slate-600/80 bg-[#0f172a]/90 px-4 py-3 text-center font-mono text-lg tracking-[0.3em] text-slate-100 outline-none placeholder:text-slate-400 placeholder:text-sm placeholder:tracking-normal focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30"
                />
              </div>

              <div>
                <label htmlFor="new-password" className="mb-2 block text-sm font-semibold text-slate-200">
                  New Password
                </label>
                <div className="relative">
                  <input
                    id="new-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter new password"
                    required
                    className="w-full rounded-xl border border-slate-600/80 bg-[#0f172a]/90 px-4 py-3 pr-14 text-slate-100 outline-none placeholder:text-slate-400 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30"
                  />
                  <EyeToggle shown={showPassword} onClick={() => setShowPassword((s) => !s)} />
                </div>
                <PasswordRuleList password={password} />
              </div>

              <div>
                <label htmlFor="confirm-new-password" className="mb-2 block text-sm font-semibold text-slate-200">
                  Re-enter New Password
                </label>
                <input
                  id="confirm-new-password"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  required
                  className="w-full rounded-xl border border-slate-600/80 bg-[#0f172a]/90 px-4 py-3 text-slate-100 outline-none placeholder:text-slate-400 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30"
                />
                {confirmPassword.length > 0 && (
                  <p className={`mt-1.5 text-xs ${password === confirmPassword ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {password === confirmPassword ? '✓ Passwords match' : '✗ Passwords do not match'}
                  </p>
                )}
              </div>

              {error && (
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-4 py-3 font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition-all hover:brightness-110 disabled:opacity-60"
              >
                {loading ? 'Updating...' : 'Reset Password'}
              </button>

              <div className="flex items-center justify-between pt-1 text-xs text-slate-400">
                <button
                  type="button"
                  onClick={() => {
                    setResetStep(1);
                    setError('');
                  }}
                  className="font-semibold text-cyan-400 hover:text-cyan-300"
                >
                  Request new code
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-semibold text-orange-400 hover:text-orange-300"
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          )}

          <div className="pt-5">
            <div className="h-px bg-slate-700/70" />
            <p className="mt-4 text-center text-xs leading-5 text-slate-400">
              By continuing, you agree to our Terms of Service and Privacy Policy
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
