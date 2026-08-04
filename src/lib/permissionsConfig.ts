// Module-level permissions configuration for Roles page
// This defines the available permissions that can be assigned to roles

export const PERMISSION_MODULES = [
  'leads',
  'customers',
  'companies',
  'contacts',
  'deals',
  'tasks',
  'quotations',
  'invoices',
  'tickets',
  'reports',
  'users',
  'roles',
  'settings',
  'products',
  'attachments',
  'activities',
  'audit',
  'emails',
  'imports',
  'notifications',
  'automations',
  'tags',
] as const;

export const PERMISSION_ACTIONS = ['read', 'write', 'delete'] as const;

export const MODULE_ACTIONS: Record<string, string[]> = {
  leads: ['read', 'write', 'delete'],
  customers: ['read', 'write', 'delete'],
  companies: ['read', 'write', 'delete'],
  contacts: ['read', 'write', 'delete'],
  deals: ['read', 'write', 'delete'],
  tasks: ['read', 'write', 'delete'],
  quotations: ['read', 'write'],
  invoices: ['read', 'write'],
  tickets: ['read', 'write', 'delete'],
  reports: ['read', 'write'],
  users: ['read', 'write', 'delete', 'invite'],
  roles: ['read', 'write', 'delete'],
  settings: ['read', 'write'],
  products: ['read', 'write', 'delete'],
  attachments: ['read', 'write', 'delete'],
  activities: ['read', 'write'],
  audit: ['read'],
  emails: ['read', 'write'],
  imports: ['read', 'write'],
  notifications: ['read', 'write'],
  automations: ['read', 'write'],
  tags: ['read', 'write', 'delete'],
};

export const MODULE_DESCRIPTIONS: Record<string, string> = {
  leads: 'Manage lead tracking and conversion',
  customers: 'Customer relationship management',
  companies: 'Company and organization data',
  contacts: 'Contact information management',
  deals: 'Deal pipeline and sales tracking',
  tasks: 'Task and activity management',
  quotations: 'Sales quotation management',
  invoices: 'Invoicing and payment tracking',
  tickets: 'Support ticket management',
  reports: 'Analytics and reporting',
  users: 'User account management',
  roles: 'Role and permission management',
  settings: 'System configuration',
  products: 'Product catalog management',
  attachments: 'File and document management',
  activities: 'Activity logging and history',
  audit: 'Audit log access',
  emails: 'Email templates and integration',
  imports: 'Data import and export',
  notifications: 'Notification management',
  automations: 'Automation rules and workflows',
  tags: 'Tag management',
};

export function getAllPossiblePermissions(): string[] {
  const allPerms: string[] = [];
  for (const module of PERMISSION_MODULES) {
    const actions = MODULE_ACTIONS[module] || PERMISSION_ACTIONS;
    for (const action of actions) {
      allPerms.push(`${module}:${action}`);
    }
  }
  return allPerms;
}
