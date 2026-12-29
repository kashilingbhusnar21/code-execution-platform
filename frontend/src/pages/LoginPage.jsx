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
          className={`flex items-center gap-1.5 ${item.ok ? 'text-emerald-700' : 'text-[#6B7280]'}`}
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
    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#6B7280] hover:text-[#111827]"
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
    <div className="ca-light min-h-screen bg-[#F6F7F9] text-[#111827]">
      <div className="flex min-h-screen items-center justify-center px-4 py-8">
        <div className="w-full max-w-md rounded-xl border border-[#E4E7EC] bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6">
            <div className="flex items-center justify-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F766E] text-white">
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M16 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M8 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#111827] leading-tight">CodeArena</h1>
                <p className="text-xs font-medium text-[#0F766E]">
                  Built by Kashiling Bhusnar
                </p>
              </div>
            </div>

            <div className="mt-5 text-center">
              <p className="text-sm font-medium text-[#4B5563]">{heading}</p>
            </div>

            {mode !== 'forgot' && (
              <div
                className="mt-5 grid grid-cols-2 gap-1 rounded-lg border border-[#E4E7EC] bg-[#F1F3F6] p-1"
                role="tablist"
                aria-label="Authentication mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => switchMode('login')}
                  className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                    mode === 'login'
                      ? 'bg-white text-[#111827] shadow-sm'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => switchMode('register')}
                  className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                    mode === 'register'
                      ? 'bg-white text-[#0F766E] shadow-sm'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  Create Account
                </button>
              </div>
            )}
          </div>

          {isGatedRedirect && !infoMessage && mode !== 'forgot' && (
            <div className="mb-4 rounded-lg border border-[#99F6E4] bg-[#F0FDFA] px-4 py-2.5 text-center text-xs text-[#0F766E] leading-relaxed">
              {mode === 'register'
                ? 'Create a free account to open problems, sheets, and mock tests. Already registered? Switch to Sign In.'
                : 'Sign in to continue to your selected page.'}
            </div>
          )}

          {infoMessage && (
            <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700 leading-relaxed">
              {infoMessage}
            </div>
          )}

          {devSignupCode && mode === 'register' && (
            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-700">
                Local Dev OTP (Disabled in Production)
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-[0.25em] text-amber-900">
                {devSignupCode}
              </p>
            </div>
          )}

          {devResetCode && mode === 'forgot' && (
            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-700">
                Local Dev Reset Code (Disabled in Production)
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-[0.25em] text-amber-900">
                {devResetCode}
              </p>
            </div>
          )}

          {/* LOGIN */}
          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-semibold text-[#374151]">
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
                  className="w-full rounded-xl border border-[#CBD2DC] bg-white px-4 py-3 text-[#111827] outline-none transition-colors placeholder:text-[#6B7280] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="password" className="text-sm font-semibold text-[#374151]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-semibold text-[#0F766E] hover:text-[#0D645E]"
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
                    className="w-full rounded-xl border border-[#CBD2DC] bg-white px-4 py-3 pr-14 text-[#111827] outline-none transition-colors placeholder:text-[#6B7280] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                  <EyeToggle shown={showPassword} onClick={() => setShowPassword((s) => !s)} />
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D645E] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Processing...' : 'Sign In'}
              </button>

              <div className="pt-2 text-center text-sm text-[#6B7280]">
                {"Don't have an account? "}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="font-semibold text-[#0F766E] transition-colors hover:text-[#0D645E]"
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
                <label htmlFor="username" className="mb-2 block text-sm font-semibold text-[#374151]">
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
                  className="w-full rounded-xl border border-[#CBD2DC] bg-white px-4 py-3 text-[#111827] outline-none transition-colors placeholder:text-[#6B7280] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="mb-2 block text-sm font-semibold text-[#374151]">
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
                  className="w-full rounded-xl border border-[#CBD2DC] bg-white px-4 py-3 text-[#111827] outline-none transition-colors placeholder:text-[#6B7280] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>

              <div>
                <label htmlFor="reg-password" className="mb-2 block text-sm font-semibold text-[#374151]">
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
                    className="w-full rounded-xl border border-[#CBD2DC] bg-white px-4 py-3 pr-14 text-[#111827] outline-none transition-colors placeholder:text-[#6B7280] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                  <EyeToggle shown={showPassword} onClick={() => setShowPassword((s) => !s)} />
                </div>
                <p className="mt-1.5 text-[11px] text-[#0F766E]">
                  Use a separate password for CodeArena — not your email password.
                </p>
                <PasswordRuleList password={password} />
              </div>

              <div>
                <label htmlFor="confirmPassword" className="mb-2 block text-sm font-semibold text-[#374151]">
                  Confirm Password
                </label>
                <input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                  required
                  className="w-full rounded-xl border border-[#CBD2DC] bg-white px-4 py-3 text-[#111827] outline-none transition-colors placeholder:text-[#6B7280] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />
                {confirmPassword.length > 0 && (
                  <p className={`mt-1.5 text-xs ${password === confirmPassword ? 'text-emerald-700' : 'text-red-700'}`}>
                    {password === confirmPassword ? '✓ Passwords match' : '✗ Passwords do not match'}
                  </p>
                )}
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D645E] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Sending OTP...' : 'Send OTP to Email'}
              </button>

              <div className="pt-2 text-center text-sm text-[#6B7280]">
                {'Already have an account? '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-semibold text-[#0F766E] transition-colors hover:text-[#0D645E]"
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
                <label htmlFor="signup-otp" className="mb-2 block text-sm font-semibold text-[#374151]">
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
                  className="w-full rounded-xl border border-[#CBD2DC] bg-white px-4 py-3 text-center font-mono text-lg tracking-[0.3em] text-[#111827] outline-none placeholder:text-[#6B7280] placeholder:text-sm placeholder:tracking-normal focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />
                <p className="mt-2 text-xs text-[#6B7280]">
                  Sent to <span className="font-semibold text-[#374151]">{email}</span>. Expires in 10 minutes.
                </p>
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D645E] disabled:opacity-60"
              >
                {loading ? 'Verifying...' : 'Verify & Create Account'}
              </button>

              <div className="flex items-center justify-between pt-1 text-xs text-[#6B7280]">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleSendSignupOtp}
                  className="font-semibold text-[#0F766E] hover:text-[#0D645E] disabled:opacity-50"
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
                  className="font-semibold text-[#0F766E] hover:text-[#0D645E]"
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
                <label htmlFor="reset-email" className="mb-2 block text-sm font-semibold text-[#374151]">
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
                  className="w-full rounded-xl border border-[#CBD2DC] bg-white px-4 py-3 text-[#111827] outline-none transition-colors placeholder:text-[#6B7280] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>

              <p className="text-[11px] text-[#6B7280] leading-relaxed">
                A 6-digit reset code will be sent privately to your registered email inbox (expires in 10 minutes, locks after 5 wrong guesses).
              </p>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D645E] disabled:opacity-60"
              >
                {loading ? 'Sending...' : 'Send Reset Code'}
              </button>

              <div className="pt-2 text-center text-sm text-[#6B7280]">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-semibold text-[#0F766E] hover:text-[#0D645E]"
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
                <label htmlFor="reset-code" className="mb-2 block text-sm font-semibold text-[#374151]">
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
                  className="w-full rounded-xl border border-[#CBD2DC] bg-white px-4 py-3 text-center font-mono text-lg tracking-[0.3em] text-[#111827] outline-none placeholder:text-[#6B7280] placeholder:text-sm placeholder:tracking-normal focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>

              <div>
                <label htmlFor="new-password" className="mb-2 block text-sm font-semibold text-[#374151]">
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
                    className="w-full rounded-xl border border-[#CBD2DC] bg-white px-4 py-3 pr-14 text-[#111827] outline-none placeholder:text-[#6B7280] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                  <EyeToggle shown={showPassword} onClick={() => setShowPassword((s) => !s)} />
                </div>
                <PasswordRuleList password={password} />
              </div>

              <div>
                <label htmlFor="confirm-new-password" className="mb-2 block text-sm font-semibold text-[#374151]">
                  Re-enter New Password
                </label>
                <input
                  id="confirm-new-password"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  required
                  className="w-full rounded-xl border border-[#CBD2DC] bg-white px-4 py-3 text-[#111827] outline-none placeholder:text-[#6B7280] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />
                {confirmPassword.length > 0 && (
                  <p className={`mt-1.5 text-xs ${password === confirmPassword ? 'text-emerald-700' : 'text-red-700'}`}>
                    {password === confirmPassword ? '✓ Passwords match' : '✗ Passwords do not match'}
                  </p>
                )}
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D645E] disabled:opacity-60"
              >
                {loading ? 'Updating...' : 'Reset Password'}
              </button>

              <div className="flex items-center justify-between pt-1 text-xs text-[#6B7280]">
                <button
                  type="button"
                  onClick={() => {
                    setResetStep(1);
                    setError('');
                  }}
                  className="font-semibold text-[#0F766E] hover:text-[#0D645E]"
                >
                  Request new code
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-semibold text-[#0F766E] hover:text-[#0D645E]"
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          )}

          <div className="pt-5">
            <div className="h-px bg-[#E4E7EC]" />
            <p className="mt-4 text-center text-xs leading-5 text-[#6B7280]">
              By continuing, you agree to our Terms of Service and Privacy Policy
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
