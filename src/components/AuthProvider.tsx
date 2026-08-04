import { useEffect, useState, useRef } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { authApi } from '@/api/auth';
import { Loader2 } from 'lucide-react';
import { useInactivityTimeout } from '@/hooks/useInactivityTimeout';
import { toast } from 'sonner';

// AuthProvider intentionally does NOT use useNavigate because it renders
// OUTSIDE the RouterProvider. Use window.location for redirects instead.
function redirectToLogin() {
  if (window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const setUser = useAuthStore((s) => s.setUser);
  const logout  = useAuthStore((s) => s.logout);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionStartTime] = useState(() => Date.now());
  const initialized = useRef(false);

  // Session duration limit: 8 hours maximum
  useEffect(() => {
    const maxSessionDuration = 8 * 60 * 60 * 1000;
    const check = () => {
      if (!useAuthStore.getState().isAuthenticated) return;
      if (Date.now() - sessionStartTime >= maxSessionDuration) {
        toast.error('Maximum session duration reached. Please log in again.');
        logout();
        redirectToLogin();
      }
    };
    const interval = setInterval(check, 60000);
    return () => clearInterval(interval);
  }, [sessionStartTime, logout]);

  // Inactivity timeout: 30 minutes
  useInactivityTimeout({
    timeoutMinutes: 30,
    warningMinutes: 2,
    onWarning: (remaining) => {
      toast.warning(`Session expiring in ${remaining} minute${remaining !== 1 ? 's' : ''} due to inactivity`, {
        duration: 120000,
        action: { label: 'Stay Logged In', onClick: () => toast.dismiss() },
      });
    },
    onTimeout: () => {
      if (!useAuthStore.getState().isAuthenticated) return;
      toast.error('You have been logged out due to inactivity');
      logout();
      redirectToLogin();
    },
  });

  const initAuth = async () => {
    console.log('[AuthProvider] initAuth called');
    // Snapshot the token at the start of init.
    const accessToken = useAuthStore.getState().accessToken;
    const user        = useAuthStore.getState().user;
    console.log('[AuthProvider] State - token:', accessToken?.substring(0, 20) + '...', 'user:', user?.email, 'path:', window.location.pathname);

    if (accessToken && !user) {
      try {
        console.log('[AuthProvider] Calling /auth/me...');
        const response = await authApi.me();
        if (response.data) {
          console.log('[AuthProvider] /auth/me success, user:', response.data.email);
          setUser(response.data);
        }
      } catch (error: any) {
        const httpStatus = error?.response?.status;
        console.log('[AuthProvider] /auth/me failed, status:', httpStatus);
        if (httpStatus === 401 || httpStatus === 403) {

          // KEY FIX: if the token in the store has CHANGED since we started
          // (user just logged in with a fresh token while this async call was
          // in flight), do NOT clear the new token — just bail out cleanly.
          const currentToken = useAuthStore.getState().accessToken;
          console.log('[AuthProvider] Token check - original:', accessToken?.substring(0, 20) + '...', 'current:', currentToken?.substring(0, 20) + '...', 'changed:', currentToken !== accessToken);
          if (currentToken !== accessToken) {
            console.log('[AuthProvider] Token changed, bailing out');
            setIsLoading(false);
            return;
          }

          const onAuthPage = ['/login', '/register', '/accept-invitation', '/forgot-password', '/quotations/accept'].some(
            p => window.location.pathname.startsWith(p)
            );
          console.log('[AuthProvider] On auth page:', onAuthPage, 'path:', window.location.pathname);

          if (onAuthPage) {
            // On auth pages: silently clear stale token, no redirect
            console.log('[AuthProvider] Clearing stale token on auth page');
            try {
              sessionStorage.removeItem('crm_access_token');
              localStorage.removeItem('crm_access_token');
            } catch {}
            useAuthStore.setState({ accessToken: null, isAuthenticated: false });
          } else {
            // On protected pages: clear and redirect
            console.log('[AuthProvider] On protected page, redirecting to login');
            logout();
            redirectToLogin();
          }
        } else {
          console.warn('Session init: non-auth error fetching profile:', error?.message);
        }
      }
    }
    console.log('[AuthProvider] initAuth complete, isLoading:', isLoading);
    setIsLoading(false);
  };

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    initAuth();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading) {
    return (
      <div style={{ height: '100vh', width: '100vw', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--crm-page-bg, #f9fafb)' }}>
        <Loader2 style={{ width: 32, height: 32, color: '#2563eb', marginBottom: 16, animation: 'spin 1s linear infinite' }} />
        <p style={{ color: '#6b7280', fontSize: 14 }}>Loading your session...</p>
      </div>
    );
  }

  return <>{children}</>;
}
