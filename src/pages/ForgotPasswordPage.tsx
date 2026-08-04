import { useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Loader2, AlertCircle, ArrowLeft, Mail, CheckCircle2 } from 'lucide-react';
import { authApi } from '@/api/auth';
import { Logo } from '@/components/Logo';

export function ForgotPasswordPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setError('');
    try {
      await authApi.forgotPassword({ email: email.trim() });
      setSuccess(true);
    } catch (err: any) {
      const d = err?.response?.data;
      if (typeof d?.detail === 'string') setError(d.detail);
      else if (typeof d?.message === 'string') setError(d.message);
      else setError('Failed to send reset email. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [email]);

  const inp: React.CSSProperties = { 
    width: '100%', 
    height: 46, 
    padding: '0 14px', 
    border: '1.5px solid #e2e8f0', 
    borderRadius: 11, 
    fontSize: 14, 
    color: '#0f172a', 
    outline: 'none', 
    background: '#f8fafc', 
    boxSizing: 'border-box', 
    transition: 'all 0.15s' 
  };
  const onF = (e: React.FocusEvent<HTMLInputElement>) => { 
    e.target.style.borderColor = '#2563eb'; 
    e.target.style.background = 'white'; 
    e.target.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.1)'; 
  };
  const onB = (e: React.FocusEvent<HTMLInputElement>) => { 
    e.target.style.borderColor = '#e2e8f0'; 
    e.target.style.background = '#f8fafc'; 
    e.target.style.boxShadow = 'none'; 
  };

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
            Reset Your<br />
            <span style={{ color: '#93c5fd' }}>Password</span>
          </h2>
          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.65)', lineHeight: 1.8, margin: '0 0 32px', maxWidth: 340 }}>
            Enter your email address and we'll send you a link to reset your password.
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
              {success ? 'Check your email' : 'Forgot password?'}
            </h1>
            <p style={{ fontSize: 14, color: '#64748b', margin: 0 }}>
              {success 
                ? 'We sent a password reset link to your email address'
                : 'Enter your email to receive a reset link'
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
                If an account exists with this email, you will receive a password reset link shortly.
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
                    Email address
                  </label>
                  <input 
                    type="email" 
                    value={email} 
                    onChange={e => setEmail(e.target.value)} 
                    required 
                    autoFocus 
                    placeholder="you@company.com" 
                    style={inp} 
                    onFocus={onF} 
                    onBlur={onB} 
                  />
                </div>
                <button 
                  type="submit" 
                  disabled={loading || !email}
                  style={{ 
                    height: 48, 
                    background: loading || !email ? '#bfdbfe' : 'linear-gradient(135deg,#2563eb 0%,#1e40af 100%)', 
                    color: 'white', 
                    border: 'none', 
                    borderRadius: 11, 
                    fontSize: 15, 
                    fontWeight: 700, 
                    cursor: loading || !email ? 'not-allowed' : 'pointer', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    gap: 8, 
                    boxShadow: loading || !email ? 'none' : '0 4px 14px rgba(37,99,235,0.4)', 
                    transition: 'all 0.2s' 
                  }}
                  onMouseEnter={e => { 
                    if (!loading && email) { 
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
                  {loading ? 'Sending...' : 'Send Reset Link'}
                </button>
              </form>
            ) : (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <Mail size={48} color="#2563eb" style={{ marginBottom: 16 }} />
                <p style={{ fontSize: 14, color: '#64748b', marginBottom: 24 }}>
                  Didn't receive the email? Check your spam folder or request a new link.
                </p>
                <button
                  type="button"
                  onClick={() => { setSuccess(false); setError(''); }}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: 13,
                    color: '#2563eb',
                    fontWeight: 600,
                    textDecoration: 'underline'
                  }}
                >
                  Send another email
                </button>
              </div>
            )}
          </div>

          <div style={{ textAlign: 'center', marginTop: 20 }}>
            <Link 
              to="/login" 
              style={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                gap: 6, 
                fontSize: 13, 
                color: '#64748b', 
                textDecoration: 'none',
                fontWeight: 500
              }}
            >
              <ArrowLeft size={14} />
              Back to sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
