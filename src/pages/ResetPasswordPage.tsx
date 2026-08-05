import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Loader2, AlertCircle, CheckCircle2, Lock, ArrowLeft } from 'lucide-react';
import { authApi } from '@/api/auth';
import { Logo } from '@/components/Logo';

function PasswordStrength({ password }: { password: string }) {
  const checks = [
    { label: '8+ characters', ok: password.length >= 8 },
    { label: 'Uppercase letter', ok: /[A-Z]/.test(password) },
    { label: 'Number', ok: /\d/.test(password) },
  ];
  const score = checks.filter(c => c.ok).length;
  const bar = ['#dc2626', '#f59e0b', '#10b981'][score - 1] ?? '#e5e7eb';

  if (!password) return null;
  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i < score ? bar : '#e5e7eb', transition: 'background 0.2s' }} />
        ))}
      </div>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {checks.map(c => (
          <span key={c.label} style={{ fontSize: 11, color: c.ok ? '#059669' : '#9ca3af', display: 'flex', alignItems: 'center', gap: 3 }}>
            {c.ok ? <CheckCircle2 size={11} /> : '○'} {c.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [form, setForm] = useState({ password: '', confirm_password: '' });

  useEffect(() => {
    if (!token) {
      setError('Invalid or missing reset token. Please request a new password reset.');
    }
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!token) {
      setError('Invalid reset token. Please request a new password reset.');
      return;
    }
    
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match.');
      return;
    }
    
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);
    try {
      await authApi.resetPassword({ token, new_password: form.password });
      setSuccess(true);
    } catch (err: any) {
      const d = err?.response?.data;
      if (typeof d?.detail === 'string') setError(d.detail);
      else if (typeof d?.message === 'string') setError(d.message);
      else setError('Failed to reset password. The link may have expired.');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = (focused: boolean): React.CSSProperties => ({
    width: '100%', 
    height: 46, 
    padding: '0 14px', 
    border: `1.5px solid ${focused ? '#2563eb' : '#e2e8f0'}`, 
    borderRadius: 11, 
    fontSize: 14, 
    color: '#0f172a', 
    outline: 'none', 
    background: focused ? 'white' : '#f8fafc', 
    boxSizing: 'border-box', 
    transition: 'all 0.15s' 
  });

  const [focusedField, setFocusedField] = useState<string>('');

  if (!token) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 24px', background: 'linear-gradient(135deg,#f0f4ff 0%,#f8fafc 60%,#f0fdf4 100%)' }}>
        <div style={{ width: '100%', maxWidth: 400, textAlign: 'center' }}>
          <AlertCircle size={48} color="#dc2626" style={{ marginBottom: 16 }} />
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#111827', marginBottom: 8 }}>Invalid Reset Link</h1>
          <p style={{ fontSize: 14, color: '#6b7280', marginBottom: 24 }}>
            The password reset link is invalid or has expired. Please request a new one.
          </p>
          <button
            onClick={() => navigate('/forgot-password')}
            style={{
              background: 'linear-gradient(135deg,#2563eb,#1d4ed8)',
              color: 'white',
              border: 'none',
              borderRadius: 11,
              padding: '12px 24px',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(37,99,235,0.3)',
            }}
          >
            Request New Reset Link
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', fontFamily: "'Inter', system-ui, sans-serif" }}>
      {/* ── Left branding panel ─── */}
      <div style={{ 
        flex: '0 0 42%', 
        display: 'flex', 
        flexDirection: 'column', 
        justifyContent: 'center', 
        background: 'linear-gradient(155deg, #0f172a 0%, #1e3a8a 55%, #1d4ed8 100%)', 
        padding: '52px 52px', 
        position: 'relative', 
        overflow: 'hidden' 
      }}>
        {/* Decorative circles */}
        <div style={{ position: 'absolute', top: -80, right: -80, width: 300, height: 300, borderRadius: '50%', background: 'rgba(255,255,255,0.04)' }} />
        <div style={{ position: 'absolute', bottom: -60, left: -60, width: 240, height: 240, borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />

        {/* Left-aligned content */}
        <div style={{ position: 'relative', zIndex: 1, textAlign: 'left' }}>
          <Logo size="lg" showText />
          <h2 style={{ fontSize: 30, fontWeight: 800, color: 'white', lineHeight: 1.3, margin: '36px 0 14px', letterSpacing: '-0.5px' }}>
            Set New<br />
            <span style={{ color: '#93c5fd' }}>Password</span>
          </h2>
          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.65)', lineHeight: 1.8, margin: '0 0 32px', maxWidth: 340 }}>
            Enter your new password below. Make sure it's strong and secure.
          </p>
        </div>
      </div>

      {/* ── Right form panel ─── */}
      <div style={{ 
        flex: 1, 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        padding: '40px 24px', 
        background: 'linear-gradient(180deg, #f8fafc 0%, #f0f4ff 100%)' 
      }}>
        <div style={{ width: '100%', maxWidth: 400 }}>
          <div style={{ marginBottom: 32, textAlign: 'center' }}>
            <h1 style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.5px', margin: '0 0 6px' }}>
              {success ? 'Password Reset Successful' : 'Reset Password'}
            </h1>
            <p style={{ fontSize: 14, color: '#64748b', margin: 0 }}>
              {success 
                ? 'Your password has been successfully reset. You can now log in with your new password.'
                : 'Enter your new password below'
              }
            </p>
          </div>

          {error && (
            <div style={{ 
              display: 'flex', 
              alignItems: 'flex-start', 
              gap: 10, 
              padding: '11px 14px', 
              background: '#fef2f2', 
              border: '1px solid #fca5a5', 
              borderRadius: 10, 
              marginBottom: 20 
            }}>
              <AlertCircle size={15} color="#dc2626" style={{ marginTop: 1, flexShrink: 0 }} />
              <span style={{ fontSize: 13, color: '#b91c1c', lineHeight: 1.45 }}>{error}</span>
            </div>
          )}

          {success && (
            <div style={{ 
              display: 'flex', 
              alignItems: 'flex-start', 
              gap: 10, 
              padding: '11px 14px', 
              background: '#f0fdf4', 
              border: '1px solid #86efac', 
              borderRadius: 10, 
              marginBottom: 20 
            }}>
              <CheckCircle2 size={15} color="#16a34a" style={{ marginTop: 1, flexShrink: 0 }} />
              <span style={{ fontSize: 13, color: '#15803d', lineHeight: 1.45 }}>
                Your password has been reset successfully. You can now log in with your new password.
              </span>
            </div>
          )}

          <div style={{ 
            background: 'white', 
            borderRadius: 20, 
            border: '1px solid #e2e8f0', 
            padding: '32px', 
            boxShadow: '0 8px 32px rgba(15,23,42,0.08)' 
          }}>
            {!success ? (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div>
                  <label style={{ 
                    display: 'block', 
                    fontSize: 12, 
                    fontWeight: 700, 
                    color: '#475569', 
                    textTransform: 'uppercase', 
                    letterSpacing: '0.06em', 
                    marginBottom: 7 
                  }}>
                    New Password
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input 
                      type={showPw ? 'text' : 'password'} 
                      value={form.password} 
                      onChange={e => setForm(f => ({ ...f, password: e.target.value }))} 
                      required 
                      placeholder="Min. 8 characters"
                      style={{ ...inputStyle(focusedField === 'password'), paddingRight: 44 }}
                      onFocus={() => setFocusedField('password')}
                      onBlur={() => setFocusedField('')}
                    />
                    <button 
                      type="button" 
                      onClick={() => setShowPw(v => !v)} 
                      style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 0 }}
                    >
                      {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <PasswordStrength password={form.password} />
                </div>

                <div>
                  <label style={{ 
                    display: 'block', 
                    fontSize: 12, 
                    fontWeight: 700, 
                    color: '#475569', 
                    textTransform: 'uppercase', 
                    letterSpacing: '0.06em', 
                    marginBottom: 7 
                  }}>
                    Confirm Password
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input 
                      type={showConfirm ? 'text' : 'password'} 
                      value={form.confirm_password} 
                      onChange={e => setForm(f => ({ ...f, confirm_password: e.target.value }))} 
                      required 
                      placeholder="••••••••"
                      style={{ 
                        ...inputStyle(focusedField === 'confirm'), 
                        paddingRight: 44, 
                        borderColor: form.confirm_password && form.confirm_password !== form.password ? '#fca5a5' : focusedField === 'confirm' ? '#2563eb' : '#e2e8f0'
                      }}
                      onFocus={() => setFocusedField('confirm')}
                      onBlur={() => setFocusedField('')}
                    />
                    <button 
                      type="button" 
                      onClick={() => setShowConfirm(v => !v)} 
                      style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 0 }}
                    >
                      {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {form.confirm_password && form.confirm_password !== form.password && (
                    <p style={{ fontSize: 12, color: '#dc2626', marginTop: 5, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <AlertCircle size={12} /> Passwords do not match
                    </p>
                  )}
                  {form.confirm_password && form.confirm_password === form.password && form.password.length >= 8 && (
                    <p style={{ fontSize: 12, color: '#059669', marginTop: 5, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <CheckCircle2 size={12} /> Passwords match
                    </p>
                  )}
                </div>

                <button 
                  type="submit" 
                  disabled={loading || !form.password || !form.confirm_password || form.password !== form.confirm_password}
                  style={{ 
                    height: 48, 
                    background: loading || !form.password || !form.confirm_password || form.password !== form.confirm_password ? '#bfdbfe' : 'linear-gradient(135deg,#2563eb 0%,#1e40af 100%)', 
                    color: 'white', 
                    border: 'none', 
                    borderRadius: 11, 
                    fontSize: 15, 
                    fontWeight: 700, 
                    cursor: loading || !form.password || !form.confirm_password || form.password !== form.confirm_password ? 'not-allowed' : 'pointer', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    gap: 8, 
                    boxShadow: loading || !form.password || !form.confirm_password || form.password !== form.confirm_password ? 'none' : '0 4px 14px rgba(37,99,235,0.4)', 
                    transition: 'all 0.2s' 
                  }}
                  onMouseEnter={e => { 
                    if (!loading && form.password && form.confirm_password && form.password === form.confirm_password) { 
                      e.currentTarget.style.transform = 'translateY(-1px)'; 
                      e.currentTarget.style.boxShadow = '0 6px 20px rgba(37,99,235,0.5)'; 
                    } 
                  }}
                  onMouseLeave={e => { 
                    e.currentTarget.style.transform = 'translateY(0)'; 
                    e.currentTarget.style.boxShadow = '0 4px 14px rgba(37,99,235,0.4)'; 
                  }}
                >
                  {loading && <Loader2 size={16} className="animate-spin" />}
                  {loading ? 'Resetting...' : 'Reset Password'}
                </button>
              </form>
            ) : (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <Lock size={48} color="#2563eb" style={{ marginBottom: 16 }} />
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  style={{
                    background: 'linear-gradient(135deg,#2563eb,#1d4ed8)',
                    color: 'white',
                    border: 'none',
                    borderRadius: 11,
                    padding: '12px 24px',
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(37,99,235,0.3)',
                  }}
                >
                  Go to Login
                </button>
              </div>
            )}
          </div>

          <div style={{ textAlign: 'center', marginTop: 20 }}>
            <button
              type="button"
              onClick={() => navigate('/login')}
              style={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                gap: 6, 
                fontSize: 13, 
                color: '#64748b', 
                textDecoration: 'none',
                fontWeight: 500,
                background: 'none',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              <ArrowLeft size={14} />
              Back to sign in
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
