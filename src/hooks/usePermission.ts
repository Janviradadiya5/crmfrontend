import { useAuthStore } from '@/stores/authStore';
import type { Permission } from '@/types/role';
import { useQuery } from '@tanstack/react-query';
import { settingsApi } from '@/api/settings';

const EMPTY_PERMISSIONS: string[] = [];

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  INR: '₹',
  AUD: 'A$',
  CAD: 'C$',
};

export function usePermission(permission: string): boolean {
  const user = useAuthStore((s) => s.user);
  return user?.permissions?.includes(permission as Permission) ?? false;
}

export function usePermissions(): string[] {
  const user = useAuthStore((s) => s.user);
  return user?.permissions ?? EMPTY_PERMISSIONS;
}

export function useHasAnyPermission(permissions: string[]): boolean {
  const user = useAuthStore((s) => s.user);
  if (!user?.permissions) return false;
  return permissions.some(p => user.permissions.includes(p as Permission));
}

export function useHasAllPermissions(permissions: string[]): boolean {
  const user = useAuthStore((s) => s.user);
  if (!user?.permissions) return false;
  return permissions.every(p => user.permissions.includes(p as Permission));
}

export function useCurrency() {
  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => settingsApi.get().then(res => res.data),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const currency = settings?.currency || 'USD';
  const currencySymbol = CURRENCY_SYMBOLS[currency] || '$';

  return {
    currency,
    currencySymbol,
  };
}
