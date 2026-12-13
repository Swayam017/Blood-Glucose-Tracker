import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import Icon from '../components/Icon';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function updateField(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: '' }));
    setServerError('');
  }

  function fillDemoAccount() {
    setForm({ email: 'demo@sweety.com', password: 'Demo@123' });
    setErrors({});
    setServerError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};

    if (!form.email.trim()) nextErrors.email = 'Please enter your email address.';
    else if (!EMAIL_PATTERN.test(form.email.trim())) nextErrors.email = 'Please enter a valid email address.';

    if (!form.password) nextErrors.password = 'Please enter your password.';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setServerError('');

    try {
      const loggedInUser = await login({
        email: form.email.trim(),
        password: form.password,
      });
      const fromPath = location.state?.from?.pathname;
      const destination =
        loggedInUser.role === 'doctor'
          ? fromPath?.startsWith('/doctor')
            ? fromPath
            : '/doctor'
          : fromPath && !fromPath.startsWith('/doctor')
            ? fromPath
            : '/';
      navigate(destination, { replace: true });
    } catch (requestError) {
      setServerError(getErrorMessage(requestError, 'Unable to log in. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <div className="auth-card">
        <span className="auth-kicker">Welcome back</span>
        <h2>Log in to Sweety</h2>
        <p className="auth-subtitle">Pick up where you left off with your glucose log.</p>

        {serverError && (
          <div className="form-alert" role="alert">
            <Icon name="alert" size={18} />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(event) => updateField('email', event.target.value)}
              aria-invalid={Boolean(errors.email)}
            />
            {errors.email && <p className="field-error">{errors.email}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="Your password"
              value={form.password}
              onChange={(event) => updateField('password', event.target.value)}
              aria-invalid={Boolean(errors.password)}
            />
            {errors.password && <p className="field-error">{errors.password}</p>}
          </div>

          <button className="btn btn-primary btn-full" type="submit" disabled={submitting}>
            {submitting ? 'Logging in...' : 'Log in'}
          </button>
        </form>

        <div className="demo-account">
          <div>
            <strong>Just exploring?</strong>
            <span>demo@sweety.com · Demo@123</span>
          </div>
          <button className="btn btn-ghost btn-small" type="button" onClick={fillDemoAccount}>
            Use demo account
          </button>
        </div>

        <div className="demo-account" style={{ marginTop: '10px' }}>
          <div>
            <strong>Are you a doctor?</strong>
            <span>doctor@sweety.com · Doctor@123</span>
          </div>
          <button
            className="btn btn-ghost btn-small"
            type="button"
            onClick={() => {
              setForm({ email: 'doctor@sweety.com', password: 'Doctor@123' });
              setErrors({});
              setServerError('');
            }}
          >
            Use doctor account
          </button>
        </div>

        <p className="auth-switch">
          New to Sweety? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </AuthLayout>
  );
}
