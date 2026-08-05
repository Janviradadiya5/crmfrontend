import { createBrowserRouter, Navigate } from 'react-router-dom';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { AcceptInvitationPage } from '@/pages/AcceptInvitationPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { ProtectedRoute } from '@/router/guards';
import { AppLayout } from '@/components/layout/AppLayout';
import { DashboardPage } from '@/pages/DashboardPage';
import { LeadsPage } from '@/pages/LeadsPage';
import { LeadDetailPage } from '@/pages/LeadDetailPage';
import { CompaniesPage } from '@/pages/CompaniesPage';
import { CompanyDetailPage } from '@/pages/CompanyDetailPage';
import { CustomersPage } from '@/pages/CustomersPage';
import { CustomerDetailPage } from '@/pages/CustomerDetailPage';
import { ContactsPage } from '@/pages/ContactsPage';
import { ContactDetailPage } from '@/pages/ContactDetailPage';
import { DealsPage } from '@/pages/DealsPage';
import { DealDetailPage } from '@/pages/DealDetailPage';
import { TasksPage } from '@/pages/TasksPage';
import { TicketsPage } from '@/pages/TicketsPage';
import { TicketDetailPage } from '@/pages/TicketDetailPage';
import { ProductsPage } from '@/pages/ProductsPage';
import { QuotationsPage } from '@/pages/QuotationsPage';
import { QuotationDetailPage } from '@/pages/QuotationDetailPage';
import { InvoicesPage } from '@/pages/InvoicesPage';
import { InvoiceDetailPage } from '@/pages/InvoiceDetailPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { AutomationsPage } from '@/pages/AutomationsPage';
import { AutomationDetailPage } from '@/pages/AutomationDetailPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { UsersPage } from '@/pages/UsersPage';
import { RolesPage } from '@/pages/RolesPage';
import { RoleDetailPage } from '@/pages/RoleDetailPage';
import { NotificationsPage } from '@/pages/NotificationsPage';
import { EmailsPage } from '@/pages/EmailsPage';
import { ImportsPage } from '@/pages/ImportsPage';
import { AuditPage } from '@/pages/AuditPage';
import { TwoFactorSetupPage } from '@/pages/TwoFactorSetupPage';
import { UserProfilePage } from '@/pages/UserProfilePage';
import { MyProfilePage } from '@/pages/MyProfilePage';
import { ActivitiesPage } from '@/pages/ActivitiesPage';
import { TagsPage } from '@/pages/TagsPage';
import { PublicQuotationAcceptPage } from '@/pages/PublicQuotationAcceptPage';

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/register',
    element: <RegisterPage />,
  },
  {
    path: '/forgot-password',
    element: <ForgotPasswordPage />,
  },
  {
    path: '/reset-password',
    element: <ResetPasswordPage />,
  },
  {
    path: '/accept-invitation',
    element: <AcceptInvitationPage />,
  },
  {
    path: '/quotations/accept/:token',
    element: <PublicQuotationAcceptPage />,
  },
  {
    element: <ProtectedRoute><AppLayout /></ProtectedRoute>,
    children: [
      { path: '/', element: <DashboardPage /> },
      { path: '/leads', element: <LeadsPage /> },
      { path: '/leads/:id', element: <LeadDetailPage /> },
      { path: '/companies', element: <CompaniesPage /> },
      { path: '/companies/:id', element: <CompanyDetailPage /> },
      { path: '/contacts', element: <ContactsPage /> },
      { path: '/contacts/:id', element: <ContactDetailPage /> },
      { path: '/customers', element: <CustomersPage /> },
      { path: '/customers/:id', element: <CustomerDetailPage /> },
      { path: '/deals', element: <DealsPage /> },
      { path: '/deals/:id', element: <DealDetailPage /> },
      { path: '/tasks', element: <TasksPage /> },
      { path: '/tickets', element: <TicketsPage /> },
      { path: '/tickets/:id', element: <TicketDetailPage /> },
      { path: '/products', element: <ProductsPage /> },
      { path: '/quotations', element: <QuotationsPage /> },
      { path: '/quotations/:id', element: <QuotationDetailPage /> },
      { path: '/invoices', element: <InvoicesPage /> },
      { path: '/invoices/:id', element: <InvoiceDetailPage /> },
      { path: '/reports', element: <ReportsPage /> },
      { path: '/automations', element: <AutomationsPage /> },
      { path: '/automations/:id', element: <AutomationDetailPage /> },
      { path: '/emails', element: <EmailsPage /> },
      { path: '/imports', element: <ImportsPage /> },
      { path: '/settings', element: <SettingsPage /> },
      { path: '/users', element: <ProtectedRoute requiredPermission="users:read"><UsersPage /></ProtectedRoute> },
      { path: '/users/me', element: <MyProfilePage /> },
      { path: '/users/:id', element: <UserProfilePage /> },
      { path: '/roles', element: <ProtectedRoute requiredPermission="roles:read"><RolesPage /></ProtectedRoute> },
      { path: '/roles/:id', element: <ProtectedRoute requiredPermission="roles:read"><RoleDetailPage /></ProtectedRoute> },
      { path: '/audit', element: <ProtectedRoute requiredPermission="audit:read"><AuditPage /></ProtectedRoute> },
      { path: '/notifications', element: <NotificationsPage /> },
      { path: '/activities', element: <ActivitiesPage /> },
      { path: '/tags', element: <TagsPage /> },
      { path: '/2fa-setup', element: <TwoFactorSetupPage /> },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
