import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, Building2, UserCheck,
  Briefcase, CheckSquare, TicketCheck, Package, FileText,
  Receipt, BarChart2, Zap, Settings, BellRing, Shield,
  Mail, Download, Activity, UserCircle, Book, Calendar, Tag
} from 'lucide-react';
import { Logo } from '@/components/Logo';
import { useNotifications } from '@/hooks/useNotifications';
import { usePermission } from '@/hooks/usePermission';

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard, permission: null },
  { path: '/leads', label: 'Leads', icon: Users, permission: 'leads:read' },
  { path: '/contacts', label: 'Contacts', icon: Book, permission: 'contacts:read' },
  { path: '/companies', label: 'Companies', icon: Building2, permission: 'companies:read' },
  { path: '/customers', label: 'Customers', icon: UserCheck, permission: 'customers:read' },
  { path: '/deals', label: 'Deals', icon: Briefcase, permission: 'deals:read' },
  { path: '/tasks', label: 'Tasks', icon: CheckSquare, permission: 'tasks:read' },
  { path: '/quotations', label: 'Quotations', icon: FileText, permission: 'quotations:read' },
  { path: '/invoices', label: 'Invoices', icon: Receipt, permission: 'invoices:read' },
  { path: '/tickets', label: 'Tickets', icon: TicketCheck, permission: 'tickets:read' },
  { path: '/products', label: 'Products', icon: Package, permission: 'products:read' },
  { path: '/reports', label: 'Reports', icon: BarChart2, permission: 'reports:read' },
  { path: '/automations', label: 'Automations', icon: Zap, permission: 'automations:read' },
  { path: '/emails', label: 'Emails', icon: Mail, permission: 'emails:read' },
  { path: '/imports', label: 'Import & Export', icon: Download, permission: 'imports:read' },
];

const adminItems = [
  { path: '/settings', label: 'Settings', icon: Settings, permission: 'settings:read' },
  { path: '/users', label: 'Users', icon: Users, permission: 'users:read' },
  { path: '/roles', label: 'Roles & Permissions', icon: Shield, permission: 'roles:read' },
  { path: '/tags', label: 'Tags', icon: Tag, permission: 'tags:read' },
  { path: '/notifications', label: 'Notifications', icon: BellRing, permission: 'notifications:read' },
  { path: '/activities', label: 'Activities', icon: Activity, permission: 'activities:read' },
  { path: '/reports', label: 'Scheduled Reports', icon: Calendar, permission: 'reports:read' },
  { path: '/audit', label: 'Audit Logs', icon: Activity, permission: 'audit:read' },
  { path: '/users/me', label: 'My Profile', icon: UserCircle, permission: null },
];

export function Sidebar() {
  const location = useLocation();
  const { data: notifData } = useNotifications();
  const unreadCount = (notifData?.data ?? []).filter((n: any) => !n.is_read).length;

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  const hasPermission = (permission: string | null) => {
    if (!permission) return true;
    return usePermission(permission);
  };

  const filteredNavItems = navItems.filter(item => hasPermission(item.permission));
  const filteredAdminItems = adminItems.filter(item => hasPermission(item.permission));

  return (
    <aside className="crm-sidebar" role="navigation" aria-label="Main navigation">
      {/* Logo */}
      <div className="crm-logo" style={{ padding: '18px 20px 16px', borderBottom: '1px solid #e5e7eb', marginBottom: '8px' }} role="banner">
        <Logo size="md" showText={true} />
      </div>

      {/* Navigation */}
      <nav className="crm-nav" aria-label="Primary">
        {filteredNavItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`crm-nav-item${active ? ' active' : ''}`}
              aria-current={active ? 'page' : undefined}
              aria-label={item.label}
            >
              <Icon className="crm-nav-icon" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}

        {filteredAdminItems.length > 0 && <div className="crm-nav-divider" role="separator" aria-orientation="horizontal" />}

        {filteredAdminItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`crm-nav-item${active ? ' active' : ''}`}
              aria-current={active ? 'page' : undefined}
              aria-label={item.label}
            >
              <Icon className="crm-nav-icon" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
