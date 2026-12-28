import React, { useState } from 'react';
import { api } from '../services/api';

const isValidEmail = (value) => /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test((value || '').trim());

const isPasswordValid = (pw) =>
  pw.length >= 6 && pw.length <= 72 && /[A-Za-z]/.test(pw) && /[0-9]|[^A-Za-z0-9\s]/.test(pw);

const AuthModal = ({ onClose, onAuthSuccess }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [signupStep, setSignupStep] = useState(1);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (isLogin) {
      setLoading(true);
      try {
        const response = await api.login(email, password);
        api.saveAuth(response.token, {
          userId: response.userId,
          username: response.username,
          email: response.email,
          role: response.role || 'USER',
        });
        onAuthSuccess();
        onClose();
      } catch (err) {
        setError(typeof err.response?.data === 'string' ? err.response.data : 'Authentication failed');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (signupStep === 1) {
      if (!isValidEmail(email)) {
        setError('Please enter a valid email address.');
        return;
      }
      if (!isPasswordValid(password)) {
        setError('Password must be 6–72 chars with a letter and a number or special character.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setLoading(true);
      try {
        const res = await api.sendRegistrationOtp(username.trim(), email.trim(), password, confirmPassword);
        setInfo(res?.message || 'Verification OTP sent to your email inbox.');
        setSignupStep(2);
      } catch (err) {
        setError(typeof err.response?.data === 'string' ? err.response.data : 'Failed to send OTP');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Please enter the 6-digit OTP.');
      return;
    }
    setLoading(true);
    try {
      const response = await api.register(username.trim(), email.trim(), password, confirmPassword, otp.trim());
      api.saveAuth(response.token, {
        userId: response.userId,
        username: response.username,
        email: response.email,
        role: response.role || 'USER',
      });
      onAuthSuccess();
      onClose();
    } catch (err) {
      setError(typeof err.response?.data === 'string' ? err.response.data : 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h2>{isLogin ? 'Login' : signupStep === 1 ? 'Register' : 'Verify Email OTP'}</h2>
          <button type="button" onClick={onClose} className="modal-close">
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {info && <div style={{ color: '#6ee7b7', fontSize: '0.85rem', marginBottom: '0.75rem' }}>{info}</div>}

          {(isLogin || signupStep === 1) && (
            <>
              {!isLogin && (
                <div className="form-group">
                  <label htmlFor="modal-username">Username</label>
                  <input
                    id="modal-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="form-group">
                <label htmlFor="modal-email">Email</label>
                <input
                  id="modal-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="modal-password">{isLogin ? 'Password' : 'Create Password'}</label>
                <input
                  id="modal-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isLogin ? 'Enter your password' : 'Create a new password'}
                  required
                />
                {!isLogin && (
                  <small style={{ color: '#cbd5e1', display: 'block', marginTop: '4px' }}>
                    Use a separate password for CodeArena — not your email password. Min 6 chars, with a letter and a number or special character.
                  </small>
                )}
              </div>

              {!isLogin && (
                <div className="form-group">
                  <label htmlFor="modal-confirm-password">Confirm Password</label>
                  <input
                    id="modal-confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm your password"
                    required
                  />
                </div>
              )}
            </>
          )}

          {!isLogin && signupStep === 2 && (
            <div className="form-group">
              <label htmlFor="modal-otp">6-Digit OTP</label>
              <input
                id="modal-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter 6-digit OTP"
                required
              />
            </div>
          )}

          {error && <div className="error">{error}</div>}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading
              ? 'Processing...'
              : isLogin
              ? 'Login'
              : signupStep === 1
              ? 'Send OTP to Email'
              : 'Verify & Register'}
          </button>

          <div className="auth-switch">
            {isLogin ? "Don't have an account? " : 'Already have an account? '}
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setSignupStep(1);
                setOtp('');
                setInfo('');
                setError('');
                setConfirmPassword('');
              }}
              className="btn-link"
            >
              {isLogin ? 'Register' : 'Login'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AuthModal;
