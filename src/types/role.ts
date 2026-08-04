export const VALID_PERMISSIONS = [
  'leads:read', 'leads:write', 'leads:delete',
  'customers:read', 'customers:write', 'customers:delete',
  'companies:read', 'companies:write', 'companies:delete',
  'contacts:read', 'contacts:write', 'contacts:delete',
  'deals:read', 'deals:write', 'deals:delete',
  'tasks:read', 'tasks:write', 'tasks:delete',
  'activities:read', 'activities:write',
  'quotations:read', 'quotations:write', 'quotations:delete',
  'invoices:read', 'invoices:write', 'invoices:delete',
  'products:read', 'products:write', 'products:delete',
  'tickets:read', 'tickets:write', 'tickets:delete',
  'reports:read', 'reports:write', 'reports:delete',
  'automations:read', 'automations:write',
  'users:read', 'users:write', 'users:delete', 'users:invite',
  'roles:read', 'roles:write', 'roles:delete',
  'settings:read', 'settings:write',
  'attachments:read', 'attachments:write', 'attachments:delete',
  'audit:read',
  'notifications:read', 'notifications:write',
  'emails:read', 'emails:write',
  'imports:read', 'imports:write',
  'tags:read', 'tags:write', 'tags:delete',
] as const;

export type Permission = typeof VALID_PERMISSIONS[number];

export interface RoleResponse {
  id: string;
  name: string;
  description: string | null;
  permissions: Permission[];
  tenant_id: string;
  version: number;
}

export interface RoleCreate {
  name: string;
  description?: string;
  permissions: Permission[];
}

export interface RoleUpdate {
  name?: string;
  description?: string;
  permissions?: Permission[];
}
