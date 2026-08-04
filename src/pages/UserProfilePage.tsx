import { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit2, RotateCcw, Ban, ShieldCheck, MapPin, Building, Clock, Phone, Smartphone, Laptop, Smartphone as SmartphoneIcon, Loader2 } from 'lucide-react';
import { useUser, useUpdateUser } from '@/hooks/useUsers';
import { attachmentsApi } from '@/api/attachments';
import axios from 'axios';
import { useUserLoginHistory } from '@/hooks/useLoginHistory';
import { usePermission } from '@/hooks/usePermission';
import { toast } from 'sonner';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';

export function UserProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: userData, isLoading, error } = useUser(id || '');
  const updateUser = useUpdateUser(id || '');
  const { data: loginHistoryData, isLoading: isLoadingHistory } = useUserLoginHistory(id || '', { limit: 10 });
  
  const [showResetPasswordDialog, setShowResetPasswordDialog] = useState(false);
  const [showDeactivateDialog, setShowDeactivateDialog] = useState(false);
  const [activeTab, setActiveTab] = useState('Overview');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  
  // Permission checks
  const canEditUsers = usePermission('users:write');
  const canDeleteUsers = usePermission('users:delete');
  const canResetPasswords = usePermission('users:invite'); // Using invite permission for password reset

  if (isLoading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', gap: 10, color: '#6b7280' }}><Loader2 size={18} className="animate-spin" /> Loading...</div>;
  if (error) return <div>Error loading user</div>;

  const user = userData;
  const loginHistory = loginHistoryData?.data ?? [];

  const handleAvatarSelect = async (file?: File | null) => {
    const f = file ?? (fileInputRef.current?.files?.[0] ?? null);
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) return toast.error('Avatar must be under 5 MB');
    try {
      const presigned = await attachmentsApi.getPresignedUpload(f.name, f.type || 'image/png');
      await axios.put(presigned.upload_url, f, { headers: { 'Content-Type': f.type || 'image/png' } });
      // Register attachment
      const attachment = await attachmentsApi.create({
        file_name: f.name,
        mime_type: f.type || 'image/png',
        storage_path: presigned.object_name,
        file_size: f.size,
        related_to_type: 'User',
        related_to_id: user?.id || '',
      });
      // Get presigned GET URL and update user profile
      const download = await attachmentsApi.getDownloadUrl(attachment.id);
      updateUser.mutate({ data: { profile_picture_url: download.download_url }, version: user?.version ?? 0 });
    } catch (err: any) {
      console.error('Avatar upload error:', err);
      toast.error(err?.response?.data?.message || 'Failed to upload avatar');
    }
  };

  const handleEditProfile = () => {
    toast.info('Edit profile feature coming soon');
  };

  const handleResetPassword = () => {
    setShowResetPasswordDialog(true);
  };

  const confirmResetPassword = () => {
    toast.info('Password reset feature coming soon');
    setShowResetPasswordDialog(false);
  };

  const handleDeactivate = () => {
    setShowDeactivateDialog(true);
  };

  const confirmDeactivate = () => {
    toast.info('User deactivation feature coming soon');
    setShowDeactivateDialog(false);
  };

  // Helper to parse user agent and determine device type
  const parseUserAgent = (userAgent: string | null) => {
    if (!userAgent) return { device: 'Unknown', icon: Laptop };
    
    const ua = userAgent.toLowerCase();
    if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone')) {
      return { device: 'Mobile Device', icon: SmartphoneIcon };
    }
    if (ua.includes('tablet') || ua.includes('ipad')) {
      return { device: 'Tablet', icon: SmartphoneIcon };
    }
    return { device: 'Desktop/Laptop', icon: Laptop };
  };

  // Format login history data for display
  const formattedLogins = loginHistory.map((login) => {
    const { device, icon } = parseUserAgent(login.user_agent);
    const loginDate = new Date(login.logged_in_at);
    return {
      date: loginDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      time: loginDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      ip: login.ip_address || '—',
      device: `${device} • ${login.user_agent?.split(' ')[0] || 'Unknown'}`,
      icon,
      loc: 'Unknown', // Backend doesn't provide location data yet
      color: '#10b981', // Default to green for successful logins
    };
  });

  return (
    <div>
      {/* Header */}
      <div className="crm-page-header" style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <ArrowLeft size={18} color="#4b5563" style={{ cursor: 'pointer' }} onClick={() => navigate(-1)} />
          <h1 className="crm-page-title" style={{ margin: 0 }}>User Profile</h1>
        </div>
        <div style={{ display: 'flex', gap: 16 }}>
          {canEditUsers && (
            <button className="crm-btn crm-btn-ghost" style={{ border: 'none', background: 'transparent' }} onClick={handleEditProfile}><Edit2 size={14} /> Edit Profile</button>
          )}
          {canResetPasswords && (
            <button className="crm-btn crm-btn-ghost" style={{ border: 'none', background: 'transparent' }} onClick={handleResetPassword}><RotateCcw size={14} /> Reset Password</button>
          )}
          {canDeleteUsers && (
            <button className="crm-btn crm-btn-ghost" style={{ border: 'none', background: 'transparent', color: '#dc2626' }} onClick={handleDeactivate}><Ban size={14} /> Deactivate</button>
          )}
        </div>
      </div>

      {/* User Info Block */}
      <div style={{ display: 'flex', gap: 24, alignItems: 'center', marginBottom: 24 }}>
        <div style={{ width: 100, height: 100, borderRadius: 8, overflow: 'hidden', border: '1px solid #e5e7eb', flexShrink: 0, position: 'relative' }}>
          <div
            style={{ width: '100%', height: '100%', cursor: canEditUsers ? 'pointer' : 'default', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            onClick={() => { if (canEditUsers) fileInputRef.current?.click(); }}
          >
            {user?.profile_picture_url ? (
              <img src={user.profile_picture_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <div className="crm-avatar" style={{ width: '100%', height: '100%', fontSize: 36, background: '#f3f4f6', color: '#374151', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {user?.first_name?.[0]}{user?.last_name?.[0]}
              </div>
            )}
          </div>
          <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => void handleAvatarSelect(e.target.files?.[0] ?? null)} />
          {canEditUsers && (
            <button onClick={() => fileInputRef.current?.click()} style={{ position: 'absolute', right: 6, bottom: 6, background: 'rgba(255,255,255,0.9)', border: '1px solid #e5e7eb', padding: '6px 8px', borderRadius: 6, fontSize: 12 }}>
              Change
            </button>
          )}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <h2 style={{ fontSize: 24, fontWeight: 700, color: '#111827', margin: 0 }}>
              {user?.first_name} {user?.last_name}
            </h2>
            <span style={{ fontSize: 13, color: '#4b5563' }}>{user?.is_active ? 'Active' : 'Inactive'}</span>
          </div>
          <div style={{ fontSize: 14, color: '#4b5563', marginBottom: 12 }}>{user?.email}</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#f3f4f6', padding: '4px 10px', borderRadius: 4, fontSize: 12, fontWeight: 500, color: '#374151' }}>
              <ShieldCheck size={14} /> {user?.role_id ? 'User' : 'User'}
            </span>
          </div>
        </div>
        <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>LAST LOGIN</div>
            <div style={{ fontSize: 13, fontWeight: 500, color: '#111827' }}>
              {formattedLogins.length > 0 
                ? `${formattedLogins[0].date} • ${formattedLogins[0].time}`
                : '—'
              }
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>CREATED ON</div>
            <div style={{ fontSize: 13, fontWeight: 500, color: '#111827' }}>
              {'—'}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 32, borderBottom: '1px solid #e5e7eb', marginBottom: 32 }}>
        {['Overview', 'Permissions', 'Login History'].map(tab => (
          <div
            key={tab}
            style={{
              padding: '0 4px 12px', fontSize: 14, fontWeight: 600, cursor: 'pointer',
              color: activeTab === tab ? '#2563eb' : '#6b7280',
              borderBottom: activeTab === tab ? '2px solid #2563eb' : '2px solid transparent'
            }}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2.5fr', gap: 40 }}>
        {/* Left Col */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <h3 style={{ fontSize: 15, fontWeight: 600, color: '#111827' }}>Contact Details</h3>
            <Edit2 size={14} color="#6b7280" style={{ cursor: 'pointer' }} />
          </div>
          
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>PHONE (WORK)</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, color: '#374151' }}>
                <Phone size={14} color="#9ca3af" /> {user?.phone || '—'}
              </div>
          </div>
          
          <div style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>PHONE (MOBILE)</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, color: '#374151' }}>
                <Smartphone size={14} color="#9ca3af" /> {user?.phone || '—'}
              </div>
          </div>
          
          <div style={{ marginBottom: 40 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>LOCATION</div>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13.5, color: '#374151' }}>
              <MapPin size={14} color="#9ca3af" style={{ marginTop: 2 }} />
              <div>
                {'—'}
              </div>
            </div>
          </div>

          <h3 style={{ fontSize: 15, fontWeight: 600, color: '#111827', marginBottom: 20 }}>Organization</h3>
          
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>DEPARTMENT</div>
            <div style={{ fontSize: 13.5, color: '#374151' }}>{'—'}</div>
          </div>
          
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>DIRECT MANAGER</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 13.5, color: '#9ca3af' }}>—</span>
            </div>
          </div>
        </div>

        {/* Right Col */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <h3 style={{ fontSize: 15, fontWeight: 600, color: '#111827' }}>Recent Login Activity</h3>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#111827', cursor: 'pointer' }}>View Full Log</span>
          </div>
          <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 24 }}>
            {isLoadingHistory ? 'Loading login history...' : `Showing the last ${formattedLogins.length} successful login events.`}
          </p>

          <table className="crm-table" style={{ border: 'none' }}>
            <thead>
              <tr style={{ background: 'transparent' }}>
                <th style={{ paddingLeft: 0, borderBottom: '1px solid #e5e7eb' }}>Date & Time</th>
                <th style={{ borderBottom: '1px solid #e5e7eb' }}>IP Address</th>
                <th style={{ borderBottom: '1px solid #e5e7eb' }}>Device / Browser</th>
                <th style={{ borderBottom: '1px solid #e5e7eb' }}>Location</th>
              </tr>
            </thead>
            <tbody>
              {isLoadingHistory ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: 40, color: '#6b7280' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                      <Loader2 size={18} className="animate-spin" /> Loading...
                    </div>
                  </td>
                </tr>
              ) : formattedLogins.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: 40, color: '#6b7280' }}>
                    No login history available
                  </td>
                </tr>
              ) : (
                formattedLogins.map((lg, i) => {
                  const DeviceIcon = lg.icon;
                  return (
                    <tr key={i} style={{ borderBottom: 'none' }}>
                      <td style={{ paddingLeft: 0, paddingBottom: 16, paddingTop: 16 }}>
                        <div style={{ fontSize: 13.5, color: '#111827', marginBottom: 4 }}>{lg.date}</div>
                        <div style={{ fontSize: 12, color: '#6b7280' }}>{lg.time}</div>
                      </td>
                      <td style={{ fontSize: 13, color: '#4b5563', fontFamily: 'monospace' }}>{lg.ip}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#4b5563' }}>
                          <DeviceIcon size={14} color="#9ca3af" />
                          {lg.device}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#111827' }}>
                          <div style={{ width: 6, height: 6, borderRadius: '50%', background: lg.color }} />
                          {lg.loc}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reset Password Confirmation Dialog */}
      <Dialog
        isOpen={showResetPasswordDialog}
        onClose={() => setShowResetPasswordDialog(false)}
        title="Reset Password"
      >
        <div style={{ padding: '20px 0' }}>
          <p style={{ color: '#374151', marginBottom: 16 }}>
            Are you sure you want to reset this user's password?
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setShowResetPasswordDialog(false)}>Cancel</Button>
            <Button variant="secondary" className="bg-red-600 text-white hover:bg-red-700" onClick={confirmResetPassword}>Reset Password</Button>
          </div>
        </div>
      </Dialog>

      {/* Deactivate Confirmation Dialog */}
      <Dialog
        isOpen={showDeactivateDialog}
        onClose={() => setShowDeactivateDialog(false)}
        title="Deactivate User"
      >
        <div style={{ padding: '20px 0' }}>
          <p style={{ color: '#374151', marginBottom: 16 }}>
            Are you sure you want to deactivate this user? This action can be reversed.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setShowDeactivateDialog(false)}>Cancel</Button>
            <Button variant="secondary" className="bg-red-600 text-white hover:bg-red-700" onClick={confirmDeactivate}>Deactivate</Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
