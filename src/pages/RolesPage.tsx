import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Shield, Loader2, AlertCircle, Edit2, Trash2 } from 'lucide-react';
import { useRoles, useCreateRole, useDeleteRole } from '@/hooks/useRoles';
import { usePermission } from '@/hooks/usePermission';
import { useUsers } from '@/hooks/useUsers';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FormSection, FormField } from '@/components/ui/ProfessionalForm';
import { toast } from 'sonner';
import type { RoleResponse } from '@/types/role';

export function RolesPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [roleToDelete, setRoleToDelete] = useState<RoleResponse | null>(null);

  const { data: rolesData, isLoading, error, refetch } = useRoles();
  const { data: usersData } = useUsers();
  const createRole = useCreateRole();
  const deleteRole = useDeleteRole();

  const canReadRoles = usePermission('roles:read');
  const canWriteRoles = usePermission('roles:write');
  const canDeleteRoles = usePermission('roles:delete');

  const roles = rolesData?.data ?? [];
  const users = usersData?.data ?? [];

  if (!canReadRoles) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: '#6b7280' }}>
        <AlertCircle size={32} style={{ marginBottom: 12 }} />
        <div>You do not have permission to view roles.</div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div style={{ padding: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: '#6b7280' }}>
        <Loader2 size={18} className="animate-spin" /> Loading roles...
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: '#dc2626' }}>
        <AlertCircle size={18} /> Error loading roles
      </div>
    );
  }

  // Compute assigned user count for each role
  const roleUserCount = (roleId: string) => {
    return users.filter(u => u.role_id === roleId).length;
  };

  const filteredRoles = roles.filter(r =>
    !search || r.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreateRole = async () => {
    if (!newRoleName.trim()) return toast.error('Role name is required');
    try {
      await createRole.mutateAsync({
        name: newRoleName,
        description: newRoleDesc,
        permissions: [],
      });
      setNewRoleName('');
      setNewRoleDesc('');
      setIsCreating(false);
      toast.success('Role created successfully');
      refetch();
    } catch {
      toast.error('Failed to create role');
    }
  };

  const handleDeleteRole = (role: RoleResponse) => {
    if (!canDeleteRoles) return toast.error('You do not have permission to delete roles');
    if (role.name.toLowerCase() === 'admin') return toast.error('Admin role cannot be deleted');
    setRoleToDelete(role);
    setShowDeleteDialog(true);
  };

  const confirmDeleteRole = () => {
    if (roleToDelete) {
      deleteRole.mutate(roleToDelete.id, {
        onSuccess: () => {
          toast.success('Role deleted successfully');
          refetch();
        },
      });
    }
    setShowDeleteDialog(false);
    setRoleToDelete(null);
  };

  return (
    <div>
      {/* Header */}
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Roles & Permissions</h1>
          <p className="crm-page-subtitle">Manage user roles and their access permissions.</p>
        </div>
        {canWriteRoles && (
          <button className="crm-btn crm-btn-primary" onClick={() => setIsCreating(true)}>
            <Plus size={14} /> Create Role
          </button>
        )}
      </div>

      {/* Filter */}
      <div className="crm-filter-row">
        <div style={{ position: 'relative', flex: 1, maxWidth: 350 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
          <input
            className="crm-filter-input"
            style={{ width: '100%', paddingLeft: 36 }}
            placeholder="Search roles..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Roles Table */}
      <div className="crm-table-wrap">
        <table className="crm-table">
          <thead>
            <tr>
              <th>ROLE</th>
              <th>DESCRIPTION</th>
              <th>PERMISSIONS</th>
              <th>USERS ASSIGNED</th>
              <th style={{ textAlign: 'right' }}>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {filteredRoles.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: 40, color: '#6b7280' }}>
                  {search ? 'No roles match your search.' : 'No roles found.'}
                </td>
              </tr>
            ) : filteredRoles.map(role => (
              <tr
                key={role.id}
                onClick={() => navigate(`/roles/${role.id}`)}
                style={{ cursor: 'pointer' }}
              >
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#e0e7ff', color: '#3730a3', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Shield size={16} />
                    </div>
                    <div style={{ fontWeight: 600, color: '#111827', fontSize: 13 }}>
                      {role.name}
                    </div>
                  </div>
                </td>
                <td style={{ fontSize: 13, color: '#6b7280' }}>
                  {role.description || '—'}
                </td>
                <td>
                  <span style={{ fontSize: 11.5, fontWeight: 600, padding: '3px 8px', borderRadius: 12, background: '#f3f4f6', color: '#374151' }}>
                    {role.permissions.length} permissions
                  </span>
                </td>
                <td>
                  <span style={{ fontSize: 11.5, fontWeight: 600, padding: '3px 8px', borderRadius: 12, background: '#dbeafe', color: '#1e40af' }}>
                    {roleUserCount(role.id)} users
                  </span>
                </td>
                <td style={{ textAlign: 'right' }} onClick={e => e.stopPropagation()}>
                  <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    {canDeleteRoles && role.name.toLowerCase() !== 'admin' && (
                      <button
                        className="crm-btn crm-btn-ghost"
                        style={{ fontSize: 12, padding: '4px 8px', color: '#dc2626' }}
                        onClick={() => handleDeleteRole(role)}
                        disabled={deleteRole.isPending}
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create Role Modal */}
      <Dialog
        isOpen={isCreating}
        onClose={() => setIsCreating(false)}
        title="Create New Role"
        subtitle="Fill in the details below to create a new role"
        icon={<Shield size={20} />}
        maxWidth="md"
        footer={
          <div className="flex items-center gap-3">
            <Button variant="secondary" onClick={() => setIsCreating(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={createRole.isPending}
              loadingText="Creating..."
              onClick={handleCreateRole}
            >
              Create Role
            </Button>
          </div>
        }
      >
        <form onSubmit={e => { e.preventDefault(); handleCreateRole(); }} className="space-y-5">
          <FormSection title="Role Information" icon={<Shield size={14} />}>
            <FormField id="name" label="Role Name" required>
              <Input
                id="name"
                placeholder="e.g. Marketing Manager"
                value={newRoleName}
                onChange={e => setNewRoleName(e.target.value)}
              />
            </FormField>
            <FormField id="description" label="Description">
              <Input
                id="description"
                placeholder="Describe this role's purpose..."
                value={newRoleDesc}
                onChange={e => setNewRoleDesc(e.target.value)}
              />
            </FormField>
          </FormSection>
        </form>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        title="Delete Role"
      >
        <div style={{ padding: '20px 0' }}>
          <p style={{ color: '#374151', marginBottom: 16 }}>
            Are you sure you want to delete "{roleToDelete?.name}"? This action cannot be undone.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setShowDeleteDialog(false)}>Cancel</Button>
            <Button variant="secondary" className="bg-red-600 text-white hover:bg-red-700" onClick={confirmDeleteRole}>Delete</Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

