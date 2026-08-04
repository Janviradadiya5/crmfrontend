import { useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, Loader2, AlertCircle, Check } from 'lucide-react';
import { authApi } from '@/api/auth';
import { Logo } from '@/components/Logo';

function PasswordStrength({ password }: { password: string }) {
  const checks = [
    { label: 'At least 8 characters', ok: password.length >= 8 },
    { label: 'Contains uppercase letter', ok: /[A-Z]/.test(password) },
    { label: 'Contains a number', ok: /\d/.test(password) },
  ];
  const strength = checks.filter(c => c.ok).length;
  const colors = ['#ef4444', '#f97316', '#22c55e'];
  const labels = ['Weak', 'Fair', 'Strong'];

  if (!password) return null;

  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{ flex: 1, height: 3, borderRadius: 99, background: i < strength ? colors[strength - 1] : '#e5e7eb', transition: 'background 0.2s' }} />
        ))}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {checks.map(c => (
          <div key={c.label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
            <div style={{ width: 14, height: 14, borderRadius: '50%', background: c.ok ? '#22c55e' : '#e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              {c.ok && <Check size={9} color="white" />}
            </div>
            <span style={{ color: c.ok ? '#374151' : '#9ca3af' }}>{c.label}</span>
          </div>
        ))}
      </div>
      {strength > 0 && (
        <div style={{ marginTop: 6, fontSize: 12, fontWeight: 600, color: colors[strength - 1] }}>
          {labels[strength - 1]} password
        </div>
      )}
    </div>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2>(1);
  const [companyName, setCompanyName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [agreed, setAgreed] = useState(false);

  const handleStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !firstName.trim() || !email.trim()) return;
    setError('');
    setStep(2);
  };

  const handleRegister = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (!/[A-Z]/.test(password)) {
      setError('Password must contain at least one uppercase letter.');
      return;
    }
    if (!/\d/.test(password)) {
      setError('Password must contain at least one number.');
      return;
    }
    if (!agreed) {
      setError('Please agree to the Terms of Service to continue.');
      return;
    }

    setLoading(true);
    try {
      await authApi.register({
        name: companyName.trim(),
        admin_email: email.trim(),
        admin_password: password,
        admin_first_name: firstName.trim(),
        admin_last_name: lastName.trim(),
      });
      setSuccess(true);
    } catch (err: any) {
      const data = err?.response?.data;
      // Pydantic v2 returns detail as array of {msg, loc} objects
      if (Array.isArray(data?.detail)) {
        const msgs = data.detail
          .map((d: any) => {
            // strip "Value error, " prefix pydantic adds
            const m: string = d.msg || '';
            return m.replace(/^Value error,\s*/i, '');
          })
          .filter(Boolean)
          .join(' • ');
        setError(msgs || 'Validation failed. Please check your inputs.');
      } else if (typeof data?.detail === 'string') {
        setError(data.detail);
      } else if (typeof data?.message === 'string') {
        setError(data.message);
      } else {
        setError('Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }, [companyName, firstName, lastName, email, password, confirmPassword, agreed]);

  // ── Success screen ──────────────────────────────────────────────────────
  if (success) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', padding: 24 }}>
        <div style={{ width: '100%', maxWidth: 400, textAlign: 'center' }}>
          <div style={{ width: 72, height: 72, background: '#ecfdf5', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
            <Check size={32} color="#22c55e" />
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#111827', marginBottom: 12 }}>Account Created!</h1>
          <p style={{ fontSize: 14.5, color: '#6b7280', lineHeight: 1.6, marginBottom: 32 }}>
            Your CRM account for <strong style={{ color: '#111827' }}>{companyName}</strong> has been created successfully.
            Check your email at <strong style={{ color: '#111827' }}>{email}</strong> for further instructions.
          </p>
          <button
            onClick={() => navigate('/login')}
            style={{ width: '100%', height: 44, background: '#2563eb', color: 'white', border: 'none', borderRadius: 8, fontSize: 14.5, fontWeight: 600, cursor: 'pointer' }}
          >
            Go to Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', padding: '40px 24px' }}>
      <div style={{ width: '100%', maxWidth: 480 }}>

        {/* Logo */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 32 }}>
          <Logo size="lg" showText={true} />
          <h1 style={{ marginTop: 18, fontSize: 24, fontWeight: 700, color: '#111827', letterSpacing: '-0.3px', textAlign: 'center' }}>
            Create your account
          </h1>
          <p style={{ marginTop: 6, fontSize: 14, color: '#6b7280', textAlign: 'center' }}>
            Get your whole team on CRM in minutes
          </p>
        </div>

        {/* Step indicator */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0, marginBottom: 28 }}>
          {['Company Info', 'Set Password'].map((label, i) => {
            const s = i + 1;
            const active = step === s;
            const done = step > s;
            return (
              <div key={s} style={{ display: 'flex', alignItems: 'center' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: '50%',
                    background: done ? '#22c55e' : active ? '#2563eb' : '#e5e7eb',
                    color: done || active ? 'white' : '#9ca3af',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 12, fontWeight: 700, transition: 'background 0.2s',
                  }}>
                    {done ? <Check size={13} /> : s}
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 600, color: active ? '#2563eb' : done ? '#22c55e' : '#9ca3af', whiteSpace: 'nowrap' }}>
                    {label}
                  </span>
                </div>
                {i < 1 && (
                  <div style={{ width: 80, height: 2, background: done ? '#22c55e' : '#e5e7eb', margin: '0 8px', marginBottom: 16, transition: 'background 0.2s' }} />
                )}
              </div>
            );
          })}
        </div>

        {/* Error */}
        {error && (
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 14px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, marginBottom: 20 }}>
            <AlertCircle size={16} color="#dc2626" style={{ marginTop: 1, flexShrink: 0 }} />
            <span style={{ fontSize: 13.5, color: '#b91c1c', lineHeight: 1.4 }}>{error}</span>
          </div>
        )}

        {/* Card */}
        <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', padding: '32px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>

          {/* ── STEP 1 ── */}
          {step === 1 && (
            <form onSubmit={handleStep1} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <label style={{ display: 'block', fontSize: 13.5, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                  Company Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  value={companyName}
                  onChange={e => setCompanyName(e.target.value)}
                  required
                  autoFocus
                  placeholder="Acme Inc."
                  style={{ width: '100%', height: 42, padding: '0 14px', border: '1.5px solid #d1d5db', borderRadius: 8, fontSize: 14, color: '#111827', outline: 'none', boxSizing: 'border-box' }}
                  onFocus={e => e.target.style.borderColor = '#2563eb'}
                  onBlur={e => e.target.style.borderColor = '#d1d5db'}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 13.5, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                    First Name <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={e => setFirstName(e.target.value)}
                    required
                    placeholder="John"
                    style={{ width: '100%', height: 42, padding: '0 14px', border: '1.5px solid #d1d5db', borderRadius: 8, fontSize: 14, color: '#111827', outline: 'none', boxSizing: 'border-box' }}
                    onFocus={e => e.target.style.borderColor = '#2563eb'}
                    onBlur={e => e.target.style.borderColor = '#d1d5db'}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 13.5, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={e => setLastName(e.target.value)}
                    placeholder="Doe"
                    style={{ width: '100%', height: 42, padding: '0 14px', border: '1.5px solid #d1d5db', borderRadius: 8, fontSize: 14, color: '#111827', outline: 'none', boxSizing: 'border-box' }}
                    onFocus={e => e.target.style.borderColor = '#2563eb'}
                    onBlur={e => e.target.style.borderColor = '#d1d5db'}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 13.5, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                  Work Email <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  placeholder="admin@company.com"
                  style={{ width: '100%', height: 42, padding: '0 14px', border: '1.5px solid #d1d5db', borderRadius: 8, fontSize: 14, color: '#111827', outline: 'none', boxSizing: 'border-box' }}
                  onFocus={e => e.target.style.borderColor = '#2563eb'}
                  onBlur={e => e.target.style.borderColor = '#d1d5db'}
                />
              </div>

              <button
                type="submit"
                disabled={!companyName.trim() || !firstName.trim() || !email.trim()}
                style={{
                  marginTop: 4, height: 44,
                  background: !companyName.trim() || !firstName.trim() || !email.trim() ? '#93c5fd' : '#2563eb',
                  color: 'white', border: 'none', borderRadius: 8,
                  fontSize: 14.5, fontWeight: 600,
                  cursor: !companyName.trim() || !firstName.trim() || !email.trim() ? 'not-allowed' : 'pointer',
                }}
              >
                Continue →
              </button>
            </form>
          )}

          {/* ── STEP 2 ── */}
          {step === 2 && (
            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {/* Summary */}
              <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 8, padding: '12px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: '#0369a1' }}>{companyName}</div>
                  <div style={{ fontSize: 12.5, color: '#0284c7' }}>{firstName} {lastName} • {email}</div>
                </div>
                <button type="button" onClick={() => { setStep(1); setError(''); }} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 12.5, color: '#0369a1', fontWeight: 600, textDecoration: 'underline' }}>
                  Edit
                </button>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 13.5, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                  Password <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    autoFocus
                    placeholder="Min. 8 characters"
                    style={{ width: '100%', height: 42, padding: '0 44px 0 14px', border: '1.5px solid #d1d5db', borderRadius: 8, fontSize: 14, color: '#111827', outline: 'none', boxSizing: 'border-box' }}
                    onFocus={e => e.target.style.borderColor = '#2563eb'}
                    onBlur={e => e.target.style.borderColor = '#d1d5db'}
                  />
                  <button type="button" onClick={() => setShowPw(v => !v)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 0 }}>
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <PasswordStrength password={password} />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 13.5, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                  Confirm Password <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showConfirmPw ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    required
                    placeholder="Re-enter password"
                    style={{
                      width: '100%', height: 42, padding: '0 44px 0 14px',
                      border: `1.5px solid ${confirmPassword && confirmPassword !== password ? '#fca5a5' : '#d1d5db'}`,
                      borderRadius: 8, fontSize: 14, color: '#111827', outline: 'none', boxSizing: 'border-box'
                    }}
                    onFocus={e => e.target.style.borderColor = '#2563eb'}
                    onBlur={e => e.target.style.borderColor = confirmPassword && confirmPassword !== password ? '#fca5a5' : '#d1d5db'}
                  />
                  <button type="button" onClick={() => setShowConfirmPw(v => !v)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 0 }}>
                    {showConfirmPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {confirmPassword && confirmPassword !== password && (
                  <p style={{ marginTop: 6, fontSize: 12, color: '#dc2626' }}>Passwords do not match</p>
                )}
                {confirmPassword && confirmPassword === password && (
                  <p style={{ marginTop: 6, fontSize: 12, color: '#22c55e', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Check size={12} /> Passwords match
                  </p>
                )}
              </div>

              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={e => setAgreed(e.target.checked)}
                  style={{ width: 16, height: 16, marginTop: 2, accentColor: '#2563eb', cursor: 'pointer', flexShrink: 0 }}
                />
                <span style={{ fontSize: 13, color: '#374151', lineHeight: 1.5 }}>
                  I agree to the{' '}
                  <a href="#" style={{ color: '#2563eb', textDecoration: 'none', fontWeight: 500 }}>Terms of Service</a>
                  {' '}and{' '}
                  <a href="#" style={{ color: '#2563eb', textDecoration: 'none', fontWeight: 500 }}>Privacy Policy</a>
                </span>
              </label>

              <div style={{ display: 'flex', gap: 12, marginTop: 4 }}>
                <button
                  type="button"
                  onClick={() => { setStep(1); setError(''); }}
                  style={{ flex: 1, height: 44, background: 'white', color: '#374151', border: '1.5px solid #d1d5db', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}
                >
                  ← Back
                </button>
                <button
                  type="submit"
                  disabled={loading || !password || !confirmPassword || !agreed}
                  style={{
                    flex: 2, height: 44,
                    background: loading || !password || !confirmPassword || !agreed ? '#93c5fd' : '#2563eb',
                    color: 'white', border: 'none', borderRadius: 8,
                    fontSize: 14.5, fontWeight: 600,
                    cursor: loading || !password || !confirmPassword || !agreed ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  }}
                >
                  {loading && <Loader2 size={16} className="animate-spin" />}
                  {loading ? 'Creating account...' : 'Create Account'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        <p style={{ textAlign: 'center', marginTop: 24, fontSize: 13.5, color: '#6b7280' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: '#2563eb', fontWeight: 600, textDecoration: 'none' }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
