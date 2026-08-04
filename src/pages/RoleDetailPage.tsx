import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Save, ArrowLeft, Shield, Plus, Loader2, AlertCircle } from 'lucide-react';
import { useRole, useUpdateRole } from '@/hooks/useRoles';
import { useUsers } from '@/hooks/useUsers';
import { usePermission } from '@/hooks/usePermission';
import { PERMISSION_MODULES, PERMISSION_ACTIONS, MODULE_ACTIONS, MODULE_DESCRIPTIONS, getAllPossiblePermissions } from '@/lib/permissionsConfig';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FormSection, FormField } from '@/components/ui/ProfessionalForm';
import { toast } from 'sonner';

export function RoleDetailPage() {
  const canReadRoles = usePermission('roles:read');
  const canWriteRoles = usePermission('roles:write');
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [permissions, setPermissions] = useState<string[]>([]);
  const [isDirty, setIsDirty] = useState(false);
  const [roleName, setRoleName] = useState('');
  const [roleDescription, setRoleDescription] = useState('');

  const { data: role, isLoading: roleLoading, error: roleError } = useRole(id!);
  const { data: usersData } = useUsers();
  const updateRole = useUpdateRole();

  const users = usersData?.data ?? [];
  const assignedUsers = users.filter(u => u.role_id === id);

  useEffect(() => {
    if (role) {
      setPermissions(role.permissions);
      setRoleName(role.name);
      setRoleDescription(role.description || '');
    }
  }, [role]);

  const togglePermission = (perm: string) => {
    setPermissions(prev => 
      prev.includes(perm) ? prev.filter(p => p !== perm) : [...prev, perm]
    );
    setIsDirty(true);
  };

  const selectAllPermissions = () => {
    setPermissions(getAllPossiblePermissions());
    setIsDirty(true);
  };

  const clearAllPermissions = () => {
    setPermissions([]);
    setIsDirty(true);
  };

  const handleSave = () => {
    if (!role || !id) return;
    updateRole.mutate(
      { id, data: { name: roleName, description: roleDescription, permissions: permissions as any }, version: role.version },
      {
        onSuccess: () => {
          toast.success('Role updated successfully');
          setIsDirty(false);
        },
      }
    );
  };

  if (roleLoading) {
    return (
      <div style={{ padding: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: '#6b7280' }}>
        <Loader2 size={18} className="animate-spin" /> Loading role...
      </div>
    );
  }

  if (!canReadRoles) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '16px', padding: '24px' }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Access Denied</h2>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, textAlign: 'center', maxWidth: '400px' }}>
          You do not have permission to access Roles. Please contact your administrator.
        </p>
      </div>
    );
  }

  if (roleError || !role) {
    return (
      <div style={{ padding: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: '#dc2626' }}>
        <AlertCircle size={18} /> Error loading role
      </div>
    );
  }

  const totalPossible = getAllPossiblePermissions().length;

  return (
    <div>
      {/* Header */}
      <div className="crm-page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            className="crm-btn crm-btn-ghost"
            style={{ padding: '8px' }}
            onClick={() => navigate('/roles')}
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="crm-page-title">{role.name}</h1>
            <p className="crm-page-subtitle">Manage permissions and assigned users for this role.</p>
          </div>
        </div>
        {canWriteRoles && (
          <Button
            type="submit"
            isLoading={updateRole.isPending}
            loadingText="Saving..."
            disabled={!isDirty}
            onClick={handleSave}
          >
            <Save size={16} className="mr-2" /> Save Changes
          </Button>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: 24 }}>
        {/* Permissions Matrix */}
        <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 600, color: '#111827' }}>Permissions</h2>
              <p style={{ fontSize: 13, color: '#6b7280', marginTop: 2 }}>
                {permissions.length} of {totalPossible} permissions granted
              </p>
            </div>
            {canWriteRoles && (
              <div style={{ display: 'flex', gap: 8 }}>
                <Button variant="secondary" size="sm" onClick={selectAllPermissions}>
                  Select All
                </Button>
                <Button variant="secondary" size="sm" onClick={clearAllPermissions}>
                  Clear All
                </Button>
              </div>
            )}
          </div>

          <div style={{ maxHeight: 'calc(100vh - 300px)', overflowY: 'auto' }}>
            <table className="crm-table" style={{ border: 'none', margin: 0 }}>
              <thead>
                <tr style={{ background: 'white' }}>
                  <th style={{ paddingLeft: 24, borderBottom: '1px solid #e5e7eb', position: 'sticky', top: 0, background: 'white' }}>MODULE</th>
                  {PERMISSION_ACTIONS.map(action => (
                    <th key={action} style={{ textAlign: 'center', borderBottom: '1px solid #e5e7eb', position: 'sticky', top: 0, background: 'white', textTransform: 'uppercase', fontSize: 11 }}>
                      {action}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PERMISSION_MODULES.map(module => {
                  const actions = MODULE_ACTIONS[module] || PERMISSION_ACTIONS;
                  return (
                    <tr key={module}>
                      <td style={{ paddingLeft: 24, verticalAlign: 'top', paddingTop: 16, paddingBottom: 16 }}>
                        <div style={{ display: 'flex', gap: 12 }}>
                          <div style={{ color: '#2563eb', marginTop: 2 }}>
                            <Shield size={14} />
                          </div>
                          <div>
                            <div style={{ fontSize: 13.5, fontWeight: 500, color: '#111827', marginBottom: 2 }}>{module}</div>
                            <div style={{ fontSize: 12, color: '#6b7280' }}>{MODULE_DESCRIPTIONS[module] || ''}</div>
                          </div>
                        </div>
                      </td>
                      {PERMISSION_ACTIONS.map(action => (
                        <td key={action} style={{ textAlign: 'center' }}>
                          {actions.includes(action) ? (
                            <input
                              type="checkbox"
                              checked={permissions.includes(`${module}:${action}`)}
                              onChange={() => canWriteRoles ? togglePermission(`${module}:${action}`) : null}
                              disabled={!canWriteRoles}
                              style={{ width: 16, height: 16, accentColor: '#2563eb', cursor: canWriteRoles ? 'pointer' : 'not-allowed' }}
                            />
                          ) : (
                            <span style={{ color: '#e5e7eb' }}>—</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Role Info */}
          <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e5e7eb', padding: 20 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, color: '#111827', marginBottom: 16 }}>Role Information</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <FormField id="name" label="Role Name">
                <Input
                  id="name"
                  value={roleName}
                  onChange={e => { setRoleName(e.target.value); setIsDirty(true); }}
                  disabled={!canWriteRoles}
                />
              </FormField>
              <FormField id="description" label="Description">
                <Input
                  id="description"
                  value={roleDescription}
                  onChange={e => { setRoleDescription(e.target.value); setIsDirty(true); }}
                  disabled={!canWriteRoles}
                />
              </FormField>
            </div>
          </div>

          {/* Assigned Users */}
          <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb' }}>
              <h3 style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Assigned Users</h3>
            </div>
            <div style={{ maxHeight: 400, overflowY: 'auto' }}>
              {assignedUsers.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: '#6b7280', fontSize: 13 }}>
                  No users assigned to this role
                </div>
              ) : (
                assignedUsers.map(user => (
                  <div
                    key={user.id}
                    style={{ padding: '12px 20px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 12 }}
                  >
                    <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#f3f4f6', color: '#6b7280', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12 }}>
                      {user.first_name?.charAt(0)}{user.last_name?.charAt(0)}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 500, color: '#111827' }}>
                        {user.first_name} {user.last_name}
                      </div>
                      <div style={{ fontSize: 12, color: '#6b7280' }}>{user.email}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
