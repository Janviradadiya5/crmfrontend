import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Mail, Phone, Shield, Camera, Key, Lock, LogOut, Clock, Laptop, Smartphone, Edit2, Save, X, CheckCircle2, AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import { useCurrentUser, useUpdateUser } from '@/hooks/useUsers';
import { authApi } from '@/api/auth';
import { attachmentsApi } from '@/api/attachments';
import { useAuthStore } from '@/stores/authStore';import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { toast } from 'sonner';
import axios from 'axios';
import { usersApi } from '@/api/users';

function InfoRow({ label, value, icon }: { label: string; value?: string | null; icon?: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <span style={{ fontSize: 11, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</span>
      <span style={{ fontSize: 14, color: '#111827', display: 'flex', alignItems: 'center', gap: 6 }}>
        {icon && <span style={{ color: '#9ca3af' }}>{icon}</span>}
        {value || '—'}
      </span>
    </div>
  );
}

export function MyProfilePage() {
  const navigate = useNavigate();
  const { logout, setUser } = useAuthStore();
  const { data: me, isLoading, refetch } = useCurrentUser();
  const updateUser = useUpdateUser(me?.id || '');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<'profile' | 'security'>('profile');
  const [isEditing, setIsEditing] = useState(false);
  const [editFirst, setEditFirst] = useState('');
  const [editLast, setEditLast] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editSig, setEditSig] = useState('');

  // Change password dialog
  const [showChangePwd, setShowChangePwd] = useState(false);
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);

  // 2FA dialog
  const [show2FASetup, setShow2FASetup] = useState(false);
  const [twoFAUri, setTwoFAUri] = useState('');
  const [twoFACode, setTwoFACode] = useState('');
  const [setting2FA, setSetting2FA] = useState(false);

  // Avatar upload
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Refresh permissions
  const [refreshingPerms, setRefreshingPerms] = useState(false);

  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, gap: 10, color: '#6b7280' }}>
        <Loader2 size={18} className="animate-spin" /> Loading profile…
      </div>
    );
  }

  if (!me) return <div style={{ padding: 40, textAlign: 'center', color: '#dc2626' }}>Failed to load profile.</div>;

  const initials = `${me.first_name?.[0] ?? ''}${me.last_name?.[0] ?? ''}`.toUpperCase();

  const openEdit = () => {
    setEditFirst(me.first_name ?? '');
    setEditLast(me.last_name ?? '');
    setEditPhone(me.phone ?? '');
    setEditSig(me.email_signature ?? '');
    setIsEditing(true);
  };

  const handleSaveProfile = () => {
    updateUser.mutate(
      { data: { first_name: editFirst.trim(), last_name: editLast.trim(), phone: editPhone.trim() || undefined, email_signature: editSig.trim() || undefined }, version: me.version },
      { onSuccess: () => { setIsEditing(false); refetch(); toast.success('Profile updated'); } }
    );
  };

  const handleAvatarChange = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) return toast.error('Avatar must be under 5 MB');
    setUploadingAvatar(true);
    try {
      const presigned = await attachmentsApi.getPresignedUpload(file.name, file.type || 'image/png');
      await axios.put(presigned.upload_url, file, { headers: { 'Content-Type': file.type || 'image/png' } });
      const attachment = await attachmentsApi.create({ file_name: file.name, mime_type: file.type || 'image/png', storage_path: presigned.object_name, file_size: file.size, related_to_type: 'User', related_to_id: me.id });
      const dl = await attachmentsApi.getDownloadUrl(attachment.id);
      updateUser.mutate({ data: { profile_picture_url: dl.download_url }, version: me.version }, { onSuccess: () => { refetch(); toast.success('Avatar updated'); } });
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to upload avatar');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPwd || !newPwd || !confirmPwd) return toast.error('All fields are required');
    if (newPwd !== confirmPwd) return toast.error('New passwords do not match');
    if (newPwd.length < 8) return toast.error('Password must be at least 8 characters');
    setChangingPwd(true);
    try {
      await authApi.changePassword({ current_password: currentPwd, new_password: newPwd });
      toast.success('Password changed successfully');
      setShowChangePwd(false);
      setCurrentPwd(''); setNewPwd(''); setConfirmPwd('');
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || e?.response?.data?.message || 'Failed to change password');
    } finally {
      setChangingPwd(false);
    }
  };

  const handleSetup2FA = async () => {
    setSetting2FA(true);
    try {
      const res = await authApi.setup2FA();
      setTwoFAUri(res.data?.provisioning_uri || '');
      setShow2FASetup(true);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to setup 2FA');
    } finally {
      setSetting2FA(false);
    }
  };

  const handleVerify2FA = async () => {
    if (twoFACode.length !== 6) return toast.error('Enter the 6-digit code');
    setSetting2FA(true);
    try {
      // Pass the current access token — user is already logged in when setting up 2FA.
      // The backend accepts ACCESS_TOKEN_TYPE for first-time 2FA activation.
      const accessToken = useAuthStore.getState().accessToken ?? '';
      await authApi.verify2FA({ totp_code: twoFACode, temp_token: accessToken });
      toast.success('Two-factor authentication enabled successfully!');
      setShow2FASetup(false);
      setTwoFACode('');
      refetch();
    } catch (e: any) {
      const msg = e?.response?.data?.detail || e?.response?.data?.message || 'Invalid code. Please try again.';
      toast.error(msg);
    } finally {
      setSetting2FA(false);
    }
  };

  const handleDisable2FA = async () => {
    try {
      await authApi.disable2FA();
      toast.success('2FA disabled');
      refetch();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to disable 2FA');
    }
  };

  const handleLogout = async () => {
    try { await authApi.logout(); } catch {}
    logout();
    navigate('/login');
  };

  const handleRefreshPermissions = async () => {
    setRefreshingPerms(true);
    try {
      const result = await authApi.refreshPermissions();
      if (result.data) {
        setUser(result.data);
        toast.success('Permissions refreshed successfully');
      }
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || 'Failed to refresh permissions');
    } finally {
      setRefreshingPerms(false);
    }
  };

  const TABS = [
    { key: 'profile' as const, label: 'Profile', icon: <User size={13} /> },
    { key: 'security' as const, label: 'Security', icon: <Shield size={13} /> },
  ];

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: '#111827', margin: 0 }}>My Profile</h1>
          <p style={{ fontSize: 13, color: '#6b7280', marginTop: 2 }}>Manage your personal information and security settings.</p>
        </div>
        <button className="crm-btn crm-btn-ghost" onClick={handleLogout} style={{ gap: 6, color: '#dc2626' }}>
          <LogOut size={14} /> Sign Out
        </button>
      </div>

      {/* Avatar + name banner */}
      <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', padding: '24px 28px', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 20 }}>
        <div style={{ position: 'relative', flexShrink: 0 }}>
          <div style={{ width: 80, height: 80, borderRadius: '50%', overflow: 'hidden', border: '3px solid #e5e7eb', cursor: 'pointer' }} onClick={() => fileInputRef.current?.click()}>
            {me.profile_picture_url ? (
              <img src={me.profile_picture_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg, #2563eb, #3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, fontWeight: 700, color: 'white' }}>
                {initials || <User size={30} color="white" />}
              </div>
            )}
            {uploadingAvatar && (
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Loader2 size={20} color="white" className="animate-spin" />
              </div>
            )}
          </div>
          <button onClick={() => fileInputRef.current?.click()} style={{ position: 'absolute', bottom: 0, right: 0, width: 26, height: 26, borderRadius: '50%', background: '#2563eb', border: '2px solid white', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
            <Camera size={12} color="white" />
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) handleAvatarChange(f); e.target.value = ''; }} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#111827' }}>{me.first_name} {me.last_name}</div>
          <div style={{ fontSize: 13, color: '#6b7280', marginTop: 3, display: 'flex', alignItems: 'center', gap: 6 }}><Mail size={13} />{me.email}</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 10, background: me.is_active ? '#ecfdf5' : '#fef2f2', color: me.is_active ? '#059669' : '#dc2626' }}>
              {me.is_active ? '● Active' : '● Inactive'}
            </span>
            {me.two_factor_enabled && (
              <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 10, background: '#eff6ff', color: '#2563eb' }}>
                <Shield size={10} style={{ display: 'inline', marginRight: 3 }} />2FA On
              </span>
            )}
          </div>
        </div>
        <button className="crm-btn crm-btn-ghost" onClick={openEdit} style={{ gap: 6 }}>
          <Edit2 size={13} /> Edit Profile
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', borderBottom: '2px solid #e5e7eb', marginBottom: 24 }}>
        {TABS.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 22px', fontSize: 13, fontWeight: 600, cursor: 'pointer', color: activeTab === tab.key ? '#2563eb' : '#6b7280', borderBottom: activeTab === tab.key ? '2px solid #2563eb' : '2px solid transparent', marginBottom: -2, background: 'none', border: 'none' }}>
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'profile' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {/* Personal info */}
          <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><User size={14} color="#2563eb" /><span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Personal Information</span></div>
              <button className="crm-btn crm-btn-ghost" style={{ fontSize: 12, gap: 5 }} onClick={openEdit}><Edit2 size={12} /> Edit</button>
            </div>
            <div style={{ padding: 20, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <InfoRow label="First Name" value={me.first_name} />
              <InfoRow label="Last Name" value={me.last_name} />
              <InfoRow label="Email" value={me.email} icon={<Mail size={12} />} />
              <InfoRow label="Phone" value={me.phone} icon={<Phone size={12} />} />
            </div>
          </div>

          {/* Account info */}
          <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #f3f4f6' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Shield size={14} color="#7c3aed" /><span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Account Details</span></div>
            </div>
            <div style={{ padding: 20, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <InfoRow label="Status" value={me.is_active ? 'Active' : 'Inactive'} />
              <InfoRow label="2FA" value={me.two_factor_enabled ? 'Enabled' : 'Disabled'} />
              <InfoRow label="Last Active" value={me.last_active_at ? new Date(me.last_active_at).toLocaleString() : '—'} icon={<Clock size={12} />} />
              <InfoRow label="Online" value={me.is_online ? 'Yes' : 'No'} />
            </div>
          </div>

          {/* Email signature */}
          {me.email_signature && (
            <div style={{ gridColumn: '1 / -1', background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid #f3f4f6' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Mail size={14} color="#059669" /><span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Email Signature</span></div>
              </div>
              <div style={{ padding: 20 }}>
                <div style={{ fontSize: 13, color: '#374151', padding: '12px 16px', background: '#f9fafb', borderRadius: 8, border: '1px solid #e5e7eb', whiteSpace: 'pre-wrap', fontFamily: 'monospace' }} dangerouslySetInnerHTML={{ __html: me.email_signature }} />
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'security' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 600 }}>
          {/* Change password */}
          <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
            <div style={{ padding: '20px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}><Key size={16} color="#2563eb" /><span style={{ fontSize: 15, fontWeight: 600, color: '#111827' }}>Password</span></div>
                <p style={{ fontSize: 13, color: '#6b7280', margin: 0 }}>Update your login password.</p>
              </div>
              <button className="crm-btn crm-btn-primary" style={{ gap: 6 }} onClick={() => setShowChangePwd(true)}>
                <Lock size={13} /> Change Password
              </button>
            </div>
          </div>

          {/* 2FA */}
          <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
            <div style={{ padding: '20px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <Shield size={16} color={me.two_factor_enabled ? '#059669' : '#6b7280'} />
                  <span style={{ fontSize: 15, fontWeight: 600, color: '#111827' }}>Two-Factor Authentication</span>
                  {me.two_factor_enabled && <span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 10, background: '#ecfdf5', color: '#059669', fontWeight: 700 }}>ON</span>}
                </div>
                <p style={{ fontSize: 13, color: '#6b7280', margin: 0 }}>
                  {me.two_factor_enabled ? 'Your account is protected with an authenticator app.' : 'Add an extra layer of security to your account.'}
                </p>
              </div>
              {me.two_factor_enabled ? (
                <button className="crm-btn crm-btn-ghost" style={{ gap: 6, color: '#dc2626' }} onClick={handleDisable2FA}><X size={13} /> Disable 2FA</button>
              ) : (
                <button className="crm-btn crm-btn-primary" style={{ gap: 6 }} disabled={setting2FA} onClick={handleSetup2FA}>
                  {setting2FA ? <Loader2 size={13} className="animate-spin" /> : <Shield size={13} />} Enable 2FA
                </button>
              )}
            </div>
          </div>

          {/* Active sessions info */}
          <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', padding: '20px 24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}><Laptop size={16} color="#7c3aed" /><span style={{ fontSize: 15, fontWeight: 600, color: '#111827' }}>Session</span></div>
            <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 16 }}>You are currently logged in. Sign out from all devices.</p>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="crm-btn crm-btn-ghost" style={{ gap: 6, color: '#dc2626' }} onClick={handleLogout}><LogOut size={13} /> Sign Out</button>
              <button className="crm-btn crm-btn-ghost" style={{ gap: 6 }} onClick={handleRefreshPermissions} disabled={refreshingPerms}>
                {refreshingPerms ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />} Refresh Permissions
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Dialog */}
      <Dialog isOpen={isEditing} onClose={() => setIsEditing(false)} title="Edit Profile" maxWidth="md">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 8 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>First Name</label>
              <input className="crm-filter-input" style={{ width: '100%' }} value={editFirst} onChange={e => setEditFirst(e.target.value)} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>Last Name</label>
              <input className="crm-filter-input" style={{ width: '100%' }} value={editLast} onChange={e => setEditLast(e.target.value)} />
            </div>
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>Phone</label>
            <input className="crm-filter-input" style={{ width: '100%' }} value={editPhone} onChange={e => setEditPhone(e.target.value)} placeholder="+1 555 000 0000" />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>Email Signature (HTML)</label>
            <textarea className="crm-filter-input" style={{ width: '100%', minHeight: 80, fontFamily: 'monospace', fontSize: 12, resize: 'vertical' }} value={editSig} onChange={e => setEditSig(e.target.value)} placeholder="<p>Best regards,<br/>Your Name</p>" />
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setIsEditing(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleSaveProfile} disabled={updateUser.isPending}>
              {updateUser.isPending ? 'Saving…' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Change Password Dialog */}
      <Dialog isOpen={showChangePwd} onClose={() => { setShowChangePwd(false); setCurrentPwd(''); setNewPwd(''); setConfirmPwd(''); }} title="Change Password" maxWidth="sm">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 8 }}>
          {[
            { label: 'Current Password', value: currentPwd, set: setCurrentPwd },
            { label: 'New Password', value: newPwd, set: setNewPwd },
            { label: 'Confirm New Password', value: confirmPwd, set: setConfirmPwd },
          ].map(field => (
            <div key={field.label}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>{field.label}</label>
              <input type="password" className="crm-filter-input" style={{ width: '100%' }} value={field.value} onChange={e => field.set(e.target.value)} />
            </div>
          ))}
          {newPwd && confirmPwd && newPwd !== confirmPwd && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#dc2626' }}><AlertTriangle size={12} /> Passwords do not match</div>
          )}
          {newPwd && newPwd.length >= 8 && newPwd === confirmPwd && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#059669' }}><CheckCircle2 size={12} /> Looks good</div>
          )}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setShowChangePwd(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleChangePassword} disabled={changingPwd || !currentPwd || !newPwd || newPwd !== confirmPwd}>
              {changingPwd ? 'Changing…' : 'Change Password'}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* 2FA Setup Dialog */}
      <Dialog isOpen={show2FASetup} onClose={() => { setShow2FASetup(false); setTwoFACode(''); }} title="Enable Two-Factor Authentication" maxWidth="sm">
        <div style={{ paddingTop: 8 }}>
          {/* Step indicators */}
          <div style={{ display: 'flex', gap: 0, marginBottom: 24 }}>
            {[{ n: '1', label: 'Scan QR' }, { n: '2', label: 'Enter Code' }, { n: '3', label: 'Done' }].map((s, i) => (
              <div key={s.n} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: i < 2 ? 'linear-gradient(135deg,#2563eb,#1d4ed8)' : '#e5e7eb', color: i < 2 ? 'white' : '#9ca3af', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700 }}>{s.n}</div>
                <span style={{ fontSize: 11, color: i < 2 ? '#2563eb' : '#9ca3af', fontWeight: 500 }}>{s.label}</span>
              </div>
            ))}
          </div>

          {/* Step 1: QR Code */}
          <div style={{ background: '#f8fafc', borderRadius: 12, border: '1px solid #e2e8f0', padding: '20px 24px', marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'linear-gradient(135deg,#2563eb,#1d4ed8)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: 11, fontWeight: 800, flexShrink: 0 }}>1</div>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Scan with your authenticator app</span>
            </div>
            <p style={{ fontSize: 12, color: '#64748b', margin: '0 0 14px', lineHeight: 1.5 }}>
              Open <strong>Google Authenticator</strong>, <strong>Authy</strong>, or any TOTP app. Tap the "+" button and scan the QR code below.
            </p>
            {twoFAUri ? (
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <div style={{ background: 'white', padding: 12, borderRadius: 10, border: '2px solid #e2e8f0', display: 'inline-block' }}>
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(twoFAUri)}&margin=4&color=1e40af`}
                    alt="2FA QR Code"
                    style={{ display: 'block', width: 180, height: 180 }}
                  />
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'center', height: 180, alignItems: 'center' }}>
                <Loader2 size={24} className="animate-spin" color="#2563eb" />
              </div>
            )}
          </div>

          {/* Step 2: Enter Code */}
          <div style={{ background: '#f8fafc', borderRadius: 12, border: '1px solid #e2e8f0', padding: '20px 24px', marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'linear-gradient(135deg,#2563eb,#1d4ed8)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: 11, fontWeight: 800, flexShrink: 0 }}>2</div>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Enter the 6-digit verification code</span>
            </div>
            <p style={{ fontSize: 12, color: '#64748b', margin: '0 0 14px', lineHeight: 1.5 }}>
              Your app will display a 6-digit code that refreshes every 30 seconds. Enter it below.
            </p>
            <input
              className="crm-filter-input"
              style={{ width: '100%', height: 56, textAlign: 'center', fontSize: 28, letterSpacing: '0.35em', fontWeight: 800, color: '#0f172a', background: 'white', border: `2px solid ${twoFACode.length === 6 ? '#2563eb' : '#e2e8f0'}`, borderRadius: 10, boxSizing: 'border-box', transition: 'border-color 0.15s' }}
              value={twoFACode}
              onChange={e => setTwoFACode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="000000"
              maxLength={6}
              autoFocus
            />
            {twoFACode.length === 6 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8, fontSize: 12, color: '#059669' }}>
                <CheckCircle2 size={13} /> Code ready to verify
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => { setShow2FASetup(false); setTwoFACode(''); }}>Cancel</Button>
            <Button variant="primary" onClick={handleVerify2FA} disabled={setting2FA || twoFACode.length < 6}>
              {setting2FA ? <><Loader2 size={14} className="animate-spin" /> Verifying…</> : <><Shield size={14} /> Enable 2FA</>}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
