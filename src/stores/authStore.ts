import { create } from 'zustand';

interface User {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  role_id: string | null;
  role_name?: string | null;
  tenant_id: string;
  permissions: string[];
}

interface AuthState {
  accessToken: string | null;
  user: User | null;
  isAuthenticated: boolean;
  setTokens: (access: string, rememberMe?: boolean) => void;
  setUser: (user: User) => void;
  logout: () => void;
}

// ── Bootstrap token on page load ──────────────────────────────────────────
// Priority: localStorage (remember me) → sessionStorage (tab session)
function readPersistedToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem('crm_access_token')
      || sessionStorage.getItem('crm_access_token')
      || null;
  } catch {
    return null;
  }
}

const _initialAccess = readPersistedToken();

export const useAuthStore = create<AuthState>()((set) => ({
  accessToken: _initialAccess,
  user: null,
  isAuthenticated: !!_initialAccess,

  setTokens: (access, rememberMe = false) => {
    // Always persist to sessionStorage so page refresh keeps the session.
    // If rememberMe is true, also persist to localStorage so the token
    // survives closing and reopening the browser tab.
    try {
      sessionStorage.setItem('crm_access_token', access);
      if (rememberMe) {
        localStorage.setItem('crm_access_token', access);
      }
    } catch {}
    set({ accessToken: access, isAuthenticated: true });
  },

  setUser: (user) => set({ user: { ...user, permissions: user.permissions ?? [] } }),

  logout: () => {
    try {
      sessionStorage.removeItem('crm_access_token');
      localStorage.removeItem('crm_access_token');
    } catch {}
    set({ accessToken: null, user: null, isAuthenticated: false });
  },
}));
