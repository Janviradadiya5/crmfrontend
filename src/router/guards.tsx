import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredPermission?: string;
}

const EMPTY_PERMISSIONS: string[] = [];

export function ProtectedRoute({ children, requiredPermission }: ProtectedRouteProps) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const permissions = useAuthStore((s) => s.user?.permissions ?? EMPTY_PERMISSIONS);
  const accessToken = useAuthStore((s) => s.accessToken);

  console.log('[ProtectedRoute] Check - auth:', isAuthenticated, 'user:', user?.email, 'token:', accessToken?.substring(0, 20) + '...', 'path:', window.location.pathname);

  if (!isAuthenticated) {
    console.log('[ProtectedRoute] Not authenticated, redirecting to login');
    return <Navigate to="/login" replace />;
  }

  if (requiredPermission && !permissions.includes(requiredPermission)) {
    console.log('[ProtectedRoute] Missing permission, redirecting to home');
    return <Navigate to="/" replace />;
  }

  console.log('[ProtectedRoute] Access granted');
  return <>{children}</>;
}
