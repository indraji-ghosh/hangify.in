import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { api } from '../api.js';
import HangifyLogo from '../components/HangifyLogo.jsx';

export default function AdminLogin({ onSuccess, onBackToStore }) {
  const [email, setEmail] = useState('admin@hangify.in');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Enter both email and password.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.login(email.trim(), password);
      onSuccess(res.admin);
    } catch (err) {
      setError(err.message || 'Sign in failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 420,
          background: '#ffffff',
          border: '2px solid #161616',
          borderRadius: 22,
          padding: '28px 24px',
          boxShadow: '0 6px 0 #161616, 0 22px 48px rgba(17, 17, 17, 0.08)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{ display: 'inline-flex', justifyContent: 'center', marginBottom: 14 }}>
            <HangifyLogo theme="light" badge="ADMIN" />
          </div>
          <h1 className="comic-title" style={{ fontSize: 30, marginBottom: 4 }}>
            ADMIN SIGN IN
          </h1>
          <p style={{ margin: 0, fontSize: 12.5, color: '#5a554c', fontWeight: 600 }}>
            Protected by scrypt hashing &amp; MongoDB session tokens
          </p>
        </div>

        <form className="dash-form" onSubmit={handleSubmit}>
          <label>
            Admin Email
            <input
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@hangify.in"
            />
          </label>

          <label>
            Password
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type={showPass ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                style={{ width: '100%', paddingRight: 40 }}
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: 6,
                  background: 'none',
                  border: 'none',
                  padding: 6,
                  display: 'inline-flex',
                  color: '#5a554c',
                }}
              >
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          {error && (
            <div
              style={{
                background: '#fee2e2',
                border: '1.5px solid #dc2626',
                color: '#991b1b',
                borderRadius: 10,
                padding: '8px 11px',
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            className="btn-comic btn-comic-rect"
            style={{ padding: 13, fontSize: 13, marginTop: 4 }}
            disabled={loading}
          >
            <Lock size={15} />
            {loading ? 'Signing In...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <div
          style={{
            marginTop: 16,
            padding: '10px 12px',
            borderRadius: 12,
            background: '#fbf7ef',
            border: '1.5px dashed #d5ccb9',
            fontSize: 11.5,
            color: '#4c473f',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 8,
            lineHeight: 1.45,
          }}
        >
          <ShieldCheck size={15} color="#15803d" style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            Credentials are configured via <code>ADMIN_EMAIL</code> and <code>ADMIN_PASSWORD</code> in{' '}
            <code>server/.env</code>. You can change your password anytime inside Settings.
          </span>
        </div>

        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <button type="button" className="btn-ghost-dark" onClick={onBackToStore}>
            <ArrowLeft size={14} /> Back to Storefront
          </button>
        </div>
      </div>
    </div>
  );
}
