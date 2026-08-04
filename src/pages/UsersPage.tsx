import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Shield, AlertCircle, Clock, MoreVertical, Loader2, RefreshCw, Trash2, Mail, Edit } from 'lucide-react';
import { useUsers, useDeactivateUser, useUpdateUser } from '@/hooks/useUsers';
import { useRoles } from '@/hooks/useRoles';
import { usePermission } from '@/hooks/usePermission';
import { useInvitations, useResendInvitation, useRevokeInvitation, useDeleteInvitation } from '@/hooks/useInvitations';
import { UserFormDrawer } from '@/components/modules/UserFormDrawer';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import type { UserResponse } from '@/types/user';
import type { InvitationResponse } from '@/types/invitation';
import { usersApi } from '@/api/users';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

function timeAgo(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function UsersPage() {
  const canRead = usePermission('users:read');
  const canInvite     = usePermission('users:invite');
  const canDeactivate = usePermission('users:delete');
  const canWriteUsers = usePermission('users:write');
  const navigate = useNavigate();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isEditDrawerOpen, setIsEditDrawerOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserResponse | null>(null);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'Users' | 'Roles' | 'Invitations'>('Users');
  const [showDeactivateDialog, setShowDeactivateDialog] = useState(false);
  const [userToDeactivate, setUserToDeactivate] = useState<UserResponse | null>(null);
  const [showReactivateDialog, setShowReactivateDialog] = useState(false);
  const [userToReactivate, setUserToReactivate] = useState<UserResponse | null>(null);
  const qc = useQueryClient();

  const { data: usersData,  isLoading: usersLoading }  = useUsers();
  const { data: rolesData } = useRoles();
  const { data: invitationsData, isLoading: invitationsLoading, refetch: refetchInvitations } = useInvitations();
  const deactivate = useDeactivateUser();
  const resendInvitation = useResendInvitation();
  const revokeInvitation = useRevokeInvitation();
  const deleteInvitation = useDeleteInvitation();

  // Build a role id → name lookup
  const roleMap = Object.fromEntries(
    (rolesData?.data ?? []).map((r: any) => [r.id, r.name])
  );

  const allUsers: UserResponse[] = usersData?.data ?? [];
  const users = allUsers.filter(u =>
    !search || `${u.first_name ?? ''} ${u.last_name ?? ''} ${u.email}`
      .toLowerCase().includes(search.toLowerCase())
  );

  const handleDeactivate = (user: UserResponse) => {
    if (!canDeactivate) return toast.error('You do not have permission to deactivate users.');
    setUserToDeactivate(user);
    setShowDeactivateDialog(true);
  };

  const confirmDeactivate = () => {
    if (userToDeactivate) {
      deactivate.mutate(userToDeactivate.id);
    }
    setShowDeactivateDialog(false);
    setUserToDeactivate(null);
  };

  const handleEdit = (user: UserResponse) => {
    if (!canWriteUsers) return toast.error('You do not have permission to edit users.');
    setSelectedUser(user);
    setIsEditDrawerOpen(true);
  };

  if (!canRead) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '16px', padding: '24px' }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Access Denied</h2>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, textAlign: 'center', maxWidth: '400px' }}>
          You do not have permission to access Users. Please contact your administrator.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="crm-page-header" style={{ marginBottom: 16 }}>
        <div>
          <h1 className="crm-page-title">Users & Roles</h1>
          <p className="crm-page-subtitle">Manage team access, roles, and permissions.</p>
        </div>
        {canInvite && (
          <button className="crm-btn crm-btn-primary" onClick={() => setIsDrawerOpen(true)}>
            <Plus size={14} /> Invite User
          </button>
        )}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 24, borderBottom: '1px solid #e5e7eb', marginBottom: 20 }}>
        {(['Users', 'Roles', 'Invitations'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '0 4px 12px', fontSize: 13.5, fontWeight: 600,
              color: activeTab === tab ? '#2563eb' : '#6b7280',
              borderBottom: activeTab === tab ? '2px solid #2563eb' : '2px solid transparent',
              background: 'none', border: 'none', cursor: 'pointer',
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Filter */}
      <div className="crm-filter-row" style={{ marginBottom: 16 }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 350 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
          <input
            className="crm-filter-input"
            style={{ width: '100%' }}
            placeholder="Search users by name or email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Users Table */}
      {activeTab === 'Users' && (
        <div className="crm-table-wrap">
          {usersLoading ? (
            <div style={{ padding: 48, textAlign: 'center', color: '#6b7280', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              <Loader2 size={18} className="animate-spin" /> Loading users...
            </div>
          ) : (
            <table className="crm-table">
              <thead>
                <tr>
                  <th>USER</th>
                  <th>ROLE</th>
                  <th>STATUS</th>
                  <th>2FA</th>
                  <th>LAST ACTIVE</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 40, color: '#6b7280' }}>
                      {search ? 'No users match your search.' : 'No users found.'}
                    </td>
                  </tr>
                ) : users.map((user) => {
                  const roleName = roleMap[user.role_id] ?? user.role_id ?? '—';
                  return (
                    <tr key={user.id}>
                      {/* Avatar + name */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{ position: 'relative', flexShrink: 0 }}>
                            {user.profile_picture_url ? (
                              <img src={user.profile_picture_url} alt=""
                                style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover', border: '1px solid #e5e7eb' }} />
                            ) : (
                              <div className="crm-avatar" style={{ width: 32, height: 32, fontSize: 12 }}>
                                {user.first_name?.charAt(0)}{user.last_name?.charAt(0)}
                              </div>
                            )}
                            {/* Online indicator */}
                            <div style={{
                              position: 'absolute', bottom: -1, right: -1,
                              width: 9, height: 9, borderRadius: '50%',
                              background: user.is_online ? '#10b981' : '#d1d5db',
                              border: '1.5px solid white',
                            }} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, color: '#111827', fontSize: 13 }}>
                              {user.first_name} {user.last_name}
                            </div>
                            <div style={{ fontSize: 12, color: '#6b7280' }}>{user.email}</div>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td>
                        <span style={{ fontSize: 11.5, fontWeight: 600, padding: '3px 8px', borderRadius: 12, background: '#e0e7ff', color: '#3730a3' }}>
                          {roleName}
                        </span>
                      </td>

                      {/* Status */}
                      <td>
                        <span style={{
                          fontSize: 11.5, fontWeight: 600, padding: '3px 8px', borderRadius: 12,
                          background: user.is_active ? '#d1fae5' : '#fee2e2',
                          color: user.is_active ? '#065f46' : '#991b1b',
                        }}>
                          {user.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      {/* 2FA status */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 13 }}>
                          {user.two_factor_enabled ? (
                            <><Shield size={13} color="#10b981" /> <span style={{ color: '#15803d' }}>Enabled</span></>
                          ) : (
                            <><AlertCircle size={13} color="#f59e0b" /> <span style={{ color: '#b45309' }}>Disabled</span></>
                          )}
                        </div>
                      </td>

                      {/* Last active */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12.5, color: '#6b7280' }}>
                          <Clock size={12} />
                          {timeAgo(user.last_active_at)}
                        </div>
                      </td>

                      {/* Actions */}
                      <td>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          {canWriteUsers && (
                            <button
                              className="crm-btn crm-btn-ghost"
                              style={{ fontSize: 12, padding: '4px 10px' }}
                              onClick={() => handleEdit(user)}
                            >
                              <Edit size={12} className="mr-1" /> Edit
                            </button>
                          )}
                          {user.is_active && canDeactivate && (
                            <button
                              className="crm-btn crm-btn-ghost"
                              style={{ fontSize: 12, padding: '4px 10px', color: '#dc2626' }}
                              onClick={() => handleDeactivate(user)}
                              disabled={deactivate.isPending}
                            >
                              Deactivate
                            </button>
                          )}
                          {!user.is_active && canWriteUsers && (
                            <button
                              className="crm-btn crm-btn-ghost"
                              style={{ fontSize: 12, padding: '4px 10px', color: '#059669' }}
                              onClick={() => {
                                setUserToReactivate(user);
                                setShowReactivateDialog(true);
                              }}
                            >
                              Reactivate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Roles Tab — redirect */}
      {activeTab === 'Roles' && (
        <div style={{ padding: 40, textAlign: 'center', color: '#6b7280' }}>
          <Shield size={32} style={{ marginBottom: 12 }} />
          <div style={{ fontWeight: 600, marginBottom: 8 }}>Manage Roles</div>
          <button className="crm-btn crm-btn-primary" onClick={() => navigate('/roles')}>
            Go to Roles Page
          </button>
        </div>
      )}

      {/* Invitations Tab */}
      {activeTab === 'Invitations' && (
        <div className="crm-table-wrap">
          {invitationsLoading ? (
            <div style={{ padding: 48, textAlign: 'center', color: '#6b7280', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              <Loader2 size={18} className="animate-spin" /> Loading invitations...
            </div>
          ) : (
            <>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: 13, color: '#6b7280' }}>
                  {(invitationsData?.data ?? []).length} pending invitation{(invitationsData?.data ?? []).length !== 1 ? 's' : ''}
                </div>
                <button className="crm-btn crm-btn-ghost" style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => refetchInvitations()}>
                  <RefreshCw size={12} />
                </button>
              </div>
              <table className="crm-table">
                <thead>
                  <tr>
                    <th>EMAIL</th>
                    <th>ROLE</th>
                    <th>INVITED BY</th>
                    <th>STATUS</th>
                    <th>EXPIRES</th>
                    <th style={{ textAlign: 'right' }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {(invitationsData?.data ?? []).length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: 40, color: '#6b7280' }}>
                        No pending invitations. Invite new team members using the "Invite User" button above.
                      </td>
                    </tr>
                  ) : (invitationsData?.data ?? []).map((invitation: InvitationResponse) => (
                    <tr key={invitation.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#f3f4f6', color: '#6b7280', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Mail size={14} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, color: '#111827', fontSize: 13 }}>{invitation.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span style={{ fontSize: 11.5, fontWeight: 600, padding: '3px 8px', borderRadius: 12, background: '#e0e7ff', color: '#3730a3' }}>
                          {invitation.role_name}
                        </span>
                      </td>
                      <td style={{ fontSize: 13, color: '#374151' }}>{invitation.invited_by_name}</td>
                      <td>
                        <span style={{
                          fontSize: 11.5, fontWeight: 600, padding: '3px 8px', borderRadius: 12,
                          background: invitation.status === 'pending' ? '#fef3c7' : invitation.status === 'accepted' ? '#d1fae5' : '#fee2e2',
                          color: invitation.status === 'pending' ? '#92400e' : invitation.status === 'accepted' ? '#065f46' : '#991b1b',
                        }}>
                          {invitation.status}
                        </span>
                      </td>
                      <td style={{ fontSize: 13, color: '#6b7280' }}>
                        {invitation.expires_at ? new Date(invitation.expires_at).toLocaleDateString() : '—'}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                          {invitation.status === 'pending' && (
                            <>
                              <button
                                className="crm-btn crm-btn-ghost"
                                style={{ fontSize: 12, padding: '4px 8px' }}
                                onClick={() => resendInvitation.mutate(invitation.id)}
                                disabled={resendInvitation.isPending}
                              >
                                <RefreshCw size={12} />
                              </button>
                              <button
                                className="crm-btn crm-btn-ghost"
                                style={{ fontSize: 12, padding: '4px 8px', color: '#d97706' }}
                                onClick={() => revokeInvitation.mutate(invitation.id)}
                                disabled={revokeInvitation.isPending}
                              >
                                Revoke
                              </button>
                            </>
                          )}
                          <button
                            className="crm-btn crm-btn-ghost"
                            style={{ fontSize: 12, padding: '4px 8px', color: '#dc2626' }}
                            onClick={() => deleteInvitation.mutate(invitation.id)}
                            disabled={deleteInvitation.isPending}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      )}

      <UserFormDrawer isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} />
      <UserFormDrawer 
        isOpen={isEditDrawerOpen} 
        onClose={() => setIsEditDrawerOpen(false)} 
        mode="edit"
        initialData={selectedUser || undefined}
      />

      {/* Deactivate Confirmation Dialog */}
      <Dialog
        isOpen={showDeactivateDialog}
        onClose={() => setShowDeactivateDialog(false)}
        title="Deactivate User"
      >
        <div style={{ padding: '20px 0' }}>
          <p style={{ color: '#374151', marginBottom: 16 }}>
            Are you sure you want to deactivate {userToDeactivate?.first_name} {userToDeactivate?.last_name}? They will not be able to log in.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setShowDeactivateDialog(false)}>Cancel</Button>
            <Button variant="secondary" className="bg-red-600 text-white hover:bg-red-700" onClick={confirmDeactivate}>Deactivate</Button>
          </div>
        </div>
      </Dialog>

      {/* Reactivate Confirmation Dialog */}
      <Dialog
        isOpen={showReactivateDialog}
        onClose={() => setShowReactivateDialog(false)}
        title="Reactivate User"
      >
        <div style={{ padding: '20px 0' }}>
          <p style={{ color: '#374151', marginBottom: 16 }}>
            Reactivate {userToReactivate?.first_name} {userToReactivate?.last_name}? They will regain access to the system.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => { setShowReactivateDialog(false); setUserToReactivate(null); }}>Cancel</Button>
            <Button variant="primary" onClick={async () => {
              if (!userToReactivate) return;
              try {
                await usersApi.update(userToReactivate.id, { is_active: true } as any, userToReactivate.version);
                toast.success(`${userToReactivate.first_name} has been reactivated`);
                setShowReactivateDialog(false);
                setUserToReactivate(null);
                qc.invalidateQueries({ queryKey: ['users'] });
              } catch (e: any) {
                toast.error(e?.response?.data?.message || 'Failed to reactivate user');
              }
            }}>Reactivate</Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
