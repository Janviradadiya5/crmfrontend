import { useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';
import { authApi } from '@/api/auth';
import { useAuthStore } from '@/stores/authStore';
import { Logo } from '@/components/Logo';
import type { TokenResponse } from '@/types/auth';

export function LoginPage() {
  const navigate = useNavigate();
  const { setTokens, setUser } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [show2FA, setShow2FA] = useState(false);
  const [twoFACode, setTwoFACode] = useState('');
  const [twoFAToken, setTwoFAToken] = useState('');

  const handleLogin = useCallback(async (e: React.FormEvent) => {
    console.log('[Login] handleLogin called');
    e.preventDefault();
    if (!email.trim() || !password) {
      console.log('[Login] Missing email or password');
      return;
    }
    console.log('[Login] Starting login with email:', email.trim());
    setLoading(true); setError('');
    try {
      const result = await authApi.login({ username: email.trim(), password });
      console.log('[Login] Result:', result);
      if ('requires_2fa' in result && result.requires_2fa) {
        console.log('[Login] 2FA required, showing 2FA form');
        // Clear any stale token from previous session so AuthProvider doesn't
        // try to call /auth/me with it and trigger an unwanted logout.
        try {
          sessionStorage.removeItem('crm_access_token');
          localStorage.removeItem('crm_access_token');
        } catch {}
        setTwoFAToken(result.temp_token || '');
        setShow2FA(true); setLoading(false); return;
      }
      console.log('[Login] No 2FA required, normal login');
      const tokenData = result as TokenResponse;
      setTokens(tokenData.access_token, rememberMe);
      try { const me = await authApi.me(); if (me.data) setUser(me.data); } catch {}
      navigate('/');
    } catch (err: any) {
      console.error('[Login] Error:', err);
      const s = err?.response?.status; const d = err?.response?.data;
      if (s === 401 || s === 403) setError('Invalid email or password. Please try again.');
      else if (typeof d?.detail === 'string') setError(d.detail);
      else if (Array.isArray(d?.detail)) setError(d.detail.map((x: any) => x.msg?.replace(/^Value error,\s*/i, '')).filter(Boolean).join(' \u2022 '));
      else if (typeof d?.message === 'string') setError(d.message);
      else setError('Login failed. Please try again.');
    } finally { setLoading(false); }
  }, [email, password, navigate, setTokens, setUser]);

  const handle2FA = useCallback(async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setError('');
    try {
      const result = await authApi.verify2FA({ totp_code: twoFACode, temp_token: twoFAToken });
      const tokenData = result as any;
      setTokens(tokenData.access_token, rememberMe);
      try { const me = await authApi.me(); if (me.data) setUser(me.data); } catch {}
      navigate('/');
    } catch { setError('Invalid 2FA code. Please try again.'); }
    finally { setLoading(false); }
  }, [twoFACode, twoFAToken, navigate, setTokens, setUser]);

  const inp: React.CSSProperties = { width: '100%', height: 46, padding: '0 14px', border: '1.5px solid #e2e8f0', borderRadius: 11, fontSize: 14, color: '#0f172a', outline: 'none', background: '#f8fafc', boxSizing: 'border-box', transition: 'all 0.15s' };
  const onF = (e: React.FocusEvent<HTMLInputElement>) => { e.target.style.borderColor = '#2563eb'; e.target.style.background = 'white'; e.target.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.1)'; };
  const onB = (e: React.FocusEvent<HTMLInputElement>) => { e.target.style.borderColor = '#e2e8f0'; e.target.style.background = '#f8fafc'; e.target.style.boxShadow = 'none'; };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', fontFamily: "'Inter', system-ui, sans-serif" }}>

      {/* ── Left branding panel ─── */}
      <div style={{ flex: '0 0 42%', display: 'flex', flexDirection: 'column', justifyContent: 'center', background: 'linear-gradient(155deg, #0f172a 0%, #1e3a8a 55%, #1d4ed8 100%)', padding: '52px 52px', position: 'relative', overflow: 'hidden' }}>
        {/* Decorative circles */}
        <div style={{ position: 'absolute', top: -80, right: -80, width: 300, height: 300, borderRadius: '50%', background: 'rgba(255,255,255,0.04)' }} />
        <div style={{ position: 'absolute', bottom: -60, left: -60, width: 240, height: 240, borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />

        {/* Left-aligned content */}
        <div style={{ position: 'relative', zIndex: 1, textAlign: 'left' }}>
          <Logo size="lg" showText />
          <h2 style={{ fontSize: 30, fontWeight: 800, color: 'white', lineHeight: 1.3, margin: '36px 0 14px', letterSpacing: '-0.5px' }}>
            Your Customers.<br />Your Growth.<br />
            <span style={{ color: '#93c5fd' }}>One CRM.</span>
          </h2>
          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.65)', lineHeight: 1.8, margin: '0 0 32px', maxWidth: 340 }}>
            Manage leads, track deals, automate follow-ups, create invoices, and monitor business performance — all in one secure platform.
          </p>
          {/* Feature list */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {['Lead Management', 'Sales Pipeline', 'Automation', 'Reports & Analytics'].map(f => (
              <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 22, height: 22, borderRadius: '50%', background: 'rgba(147,197,253,0.2)', border: '1.5px solid rgba(147,197,253,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <span style={{ color: '#93c5fd', fontSize: 12, fontWeight: 800, lineHeight: 1 }}>&#10003;</span>
                </div>
                <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.88)', fontWeight: 500 }}>{f}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right form panel ─── */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 24px', background: 'linear-gradient(180deg, #f8fafc 0%, #f0f4ff 100%)' }}>
        <div style={{ width: '100%', maxWidth: 400 }}>

          <div style={{ marginBottom: 32, textAlign: 'center' }}>
            <h1 style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.5px', margin: '0 0 6px' }}>
              {show2FA ? 'Verify your identity' : 'Sign in'}
            </h1>
            <p style={{ fontSize: 14, color: '#64748b', margin: 0 }}>
              {show2FA ? 'Enter the 6-digit code from your authenticator app' : 'Enter your credentials to access your workspace'}
            </p>
          </div>

          {error && (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '11px 14px', background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 10, marginBottom: 20 }}>
              <AlertCircle size={15} color="#dc2626" style={{ marginTop: 1, flexShrink: 0 }} />
              <span style={{ fontSize: 13, color: '#b91c1c', lineHeight: 1.45 }}>{error}</span>
            </div>
          )}

          <div style={{ background: 'white', borderRadius: 20, border: '1px solid #e2e8f0', padding: '32px', boxShadow: '0 8px 32px rgba(15,23,42,0.08)' }}>
            {!show2FA ? (
              <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 7 }}>Email address</label>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoFocus placeholder="you@company.com" style={inp} onFocus={onF} onBlur={onB} />
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 7 }}>
                    <label style={{ fontSize: 12, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Password</label>
                    <Link to="/forgot-password" style={{ fontSize: 12, color: '#2563eb', textDecoration: 'none', fontWeight: 600 }}>Forgot?</Link>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <input type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••" style={{ ...inp, paddingRight: 46 }} onFocus={onF} onBlur={onB} />
                    <button type="button" onClick={() => setShowPw(v => !v)} style={{ position: 'absolute', right: 13, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0, display: 'flex' }}>
                      {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 9, cursor: 'pointer' }}>
                  <input type="checkbox" checked={rememberMe} onChange={e => setRememberMe(e.target.checked)} style={{ width: 16, height: 16, accentColor: '#2563eb', cursor: 'pointer' }} />
                  <span style={{ fontSize: 13, color: '#475569' }}>Keep me signed in for 30 days</span>
                </label>
                <button type="submit" disabled={loading || !email || !password}
                  style={{ height: 48, background: loading || !email || !password ? '#bfdbfe' : 'linear-gradient(135deg,#2563eb 0%,#1e40af 100%)', color: 'white', border: 'none', borderRadius: 11, fontSize: 15, fontWeight: 700, cursor: loading || !email || !password ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: loading || !email || !password ? 'none' : '0 4px 14px rgba(37,99,235,0.4)', transition: 'all 0.2s' }}
                  onMouseEnter={e => { if (!loading && email && password) { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(37,99,235,0.5)'; } }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(37,99,235,0.4)'; }}
                >
                  {loading && <Loader2 size={16} className="animate-spin" />}
                  {loading ? 'Signing in...' : 'Sign in \u2192'}
                </button>
              </form>
            ) : (
              <form onSubmit={handle2FA} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 7 }}>Authentication Code</label>
                  <input type="text" value={twoFACode} onChange={e => setTwoFACode(e.target.value.replace(/\D/g, '').slice(0, 6))} required autoFocus placeholder="000000" maxLength={6}
                    style={{ ...inp, height: 60, fontSize: 30, fontWeight: 800, letterSpacing: '0.4em', textAlign: 'center' }} onFocus={onF} onBlur={onB} />
                </div>
                <button type="submit" disabled={loading || twoFACode.length < 6}
                  style={{ height: 48, background: loading || twoFACode.length < 6 ? '#bfdbfe' : 'linear-gradient(135deg,#2563eb,#1e40af)', color: 'white', border: 'none', borderRadius: 11, fontSize: 15, fontWeight: 700, cursor: loading || twoFACode.length < 6 ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: '0 4px 14px rgba(37,99,235,0.35)' }}>
                  {loading && <Loader2 size={16} className="animate-spin" />}
                  {loading ? 'Verifying...' : 'Verify & Sign In \u2192'}
                </button>
                <button type="button" onClick={() => { setShow2FA(false); setError(''); setTwoFACode(''); }}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, color: '#64748b', textAlign: 'center' }}>
                  \u2190 Back to login
                </button>
              </form>
            )}
          </div>

          {!show2FA && (
            <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: '#64748b' }}>
              Don't have an account?{' '}
              <Link to="/register" style={{ color: '#2563eb', fontWeight: 700, textDecoration: 'none' }}>Create account</Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
