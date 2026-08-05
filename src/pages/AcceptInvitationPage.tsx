import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, AlertCircle, CheckCircle2, User, Lock } from 'lucide-react';
import { usersApi } from '@/api/users';
import { useAuthStore } from '@/stores/authStore';
import { Logo } from '@/components/Logo';
import { toast } from 'sonner';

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

export function AcceptInvitationPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const setTokens = useAuthStore(s => s.setTokens);
  const setUser = useAuthStore(s => s.setUser);

  const [loading,    setLoading]    = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error,      setError]      = useState('');
  const [showPw,     setShowPw]     = useState(false);
  const [showConfirm,setShowConfirm]= useState(false);
  const [form, setForm] = useState({ first_name: '', last_name: '', password: '', confirm_password: '' });

  useEffect(() => {
    if (!token) { toast.error('Invalid invitation link'); navigate('/login'); return; }
    setLoading(false);
  }, [token, navigate]);

  const field = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!token) return;
    if (form.password !== form.confirm_password) { setError('Passwords do not match.'); return; }
    if (form.password.length < 8)                { setError('Password must be at least 8 characters.'); return; }

    setSubmitting(true);
    try {
      const res = await usersApi.acceptInvitation(token, { first_name: form.first_name, last_name: form.last_name, password: form.password });
      setTokens(res.access_token, true); // remember on invitation accept
      
      // Fetch user data after setting token for proper authentication
      const { authApi } = await import('@/api/auth');
      const userResponse = await authApi.me();
      setUser(userResponse.data);
      
      toast.success('Welcome! Your account is ready.');
      navigate('/');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.response?.data?.detail || 'Failed to accept invitation. The link may have expired.';
      setError(typeof msg === 'string' ? msg : 'Failed to accept invitation.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = (focused: boolean): React.CSSProperties => ({
    width: '100%', height: 44, padding: '0 14px', border: `1.5px solid ${focused ? '#2563eb' : '#e5e7eb'}`,
    borderRadius: 10, fontSize: 14, color: '#111827', outline: 'none', background: focused ? 'white' : '#f9fafb',
    boxSizing: 'border-box', transition: 'all 0.15s',
  });

  const [focusedField, setFocusedField] = useState<string>('');

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#f0f4ff,#f8fafc,#f0fdf4)' }}>
      <Loader2 size={22} className="animate-spin" color="#2563eb" />
    </div>
  );

  if (!token) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: '#dc2626', fontSize: 15, fontWeight: 600 }}>Invalid invitation link.</div>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 24px', background: 'linear-gradient(135deg,#f0f4ff 0%,#f8fafc 60%,#f0fdf4 100%)' }}>
      <div style={{ width: '100%', maxWidth: 460 }}>

        {/* Logo + heading */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 32 }}>
          <Logo size="lg" showText />
          <h1 style={{ marginTop: 20, fontSize: 26, fontWeight: 700, color: '#111827', letterSpacing: '-0.5px', textAlign: 'center' }}>
            You've been invited!
          </h1>
          <p style={{ marginTop: 6, fontSize: 14, color: '#6b7280', textAlign: 'center' }}>
            Complete your profile to join the workspace and get started.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 14px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, marginBottom: 20 }}>
            <AlertCircle size={16} color="#dc2626" style={{ marginTop: 1, flexShrink: 0 }} />
            <span style={{ fontSize: 13.5, color: '#b91c1c', lineHeight: 1.4 }}>{error}</span>
          </div>
        )}

        {/* Card */}
        <div style={{ background: 'white', borderRadius: 16, border: '1px solid #e5e7eb', padding: '32px', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

            {/* Name row */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              {(['first_name', 'last_name'] as const).map(key => (
                <div key={key}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 7 }}>
                    {key === 'first_name' ? 'First Name' : 'Last Name'}
                  </label>
                  <input
                    type="text" value={form[key]} onChange={field(key)} required
                    placeholder={key === 'first_name' ? 'John' : 'Doe'}
                    style={inputStyle(focusedField === key)}
                    onFocus={() => setFocusedField(key)}
                    onBlur={() => setFocusedField('')}
                  />
                </div>
              ))}
            </div>

            {/* Password */}
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 7 }}>
                Set Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPw ? 'text' : 'password'} value={form.password} onChange={field('password')}
                  required placeholder="Min. 8 characters"
                  style={{ ...inputStyle(focusedField === 'password'), paddingRight: 44 }}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField('')}
                />
                <button type="button" onClick={() => setShowPw(v => !v)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 0 }}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <PasswordStrength password={form.password} />
            </div>

            {/* Confirm password */}
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 7 }}>
                Confirm Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showConfirm ? 'text' : 'password'} value={form.confirm_password} onChange={field('confirm_password')}
                  required placeholder="••••••••"
                  style={{ ...inputStyle(focusedField === 'confirm'), paddingRight: 44, borderColor: form.confirm_password && form.confirm_password !== form.password ? '#fca5a5' : focusedField === 'confirm' ? '#2563eb' : '#e5e7eb' }}
                  onFocus={() => setFocusedField('confirm')}
                  onBlur={() => setFocusedField('')}
                />
                <button type="button" onClick={() => setShowConfirm(v => !v)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 0 }}>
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

            {/* Submit */}
            <button
              type="submit"
              disabled={submitting || !form.first_name || !form.last_name || !form.password || form.password !== form.confirm_password}
              style={{ height: 46, background: (submitting || !form.first_name || !form.last_name || !form.password || form.password !== form.confirm_password) ? '#bfdbfe' : 'linear-gradient(135deg,#2563eb,#1d4ed8)', color: 'white', border: 'none', borderRadius: 10, fontSize: 15, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 4, boxShadow: submitting ? 'none' : '0 4px 12px rgba(37,99,235,0.3)', transition: 'all 0.15s' }}
            >
              {submitting ? <><Loader2 size={16} className="animate-spin" /> Setting up your account…</> : <><User size={15} /> Accept Invitation & Join</>}
            </button>

          </form>
        </div>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: '#9ca3af' }}>
          Already have an account?{' '}
          <a href="/login" style={{ color: '#2563eb', fontWeight: 600, textDecoration: 'none' }}>Sign in</a>
        </p>
      </div>
    </div>
  );
}
