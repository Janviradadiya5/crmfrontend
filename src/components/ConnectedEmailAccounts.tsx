import { useState, useEffect } from 'react';
import { Mail, Globe, X, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import { useEmailAccounts, useDisconnectAccount } from '@/hooks/useEmails';
import { emailsApi } from '@/api/emails';
import { toast } from 'sonner';
import { useSearchParams } from 'react-router-dom';

export function ConnectedEmailAccounts() {
  const { data: accounts, isLoading, refetch } = useEmailAccounts();
  const disconnectAccount = useDisconnectAccount();
  const [searchParams] = useSearchParams();
  const [showDisconnectConfirm, setShowDisconnectConfirm] = useState<string | null>(null);

  // Handle OAuth callback
  useEffect(() => {
    const connected = searchParams.get('connected');
    if (connected === 'success') {
      toast.success('Email account connected successfully');
      refetch();
      // Clean up URL
      window.history.replaceState({}, '', window.location.pathname);
    } else if (connected === 'error') {
      toast.error('Failed to connect email account');
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [searchParams, refetch]);

  const handleConnect = async (provider: 'google' | 'microsoft') => {
    try {
      const { auth_url } = await emailsApi.getConnectUrl(provider);
      window.location.href = auth_url;
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Failed to get authorization URL');
    }
  };

  const handleDisconnect = async (accountId: string) => {
    disconnectAccount.mutate(accountId, {
      onSuccess: () => {
        setShowDisconnectConfirm(null);
      },
    });
  };

  const getProviderIcon = (provider: string) => {
    if (provider.toLowerCase() === 'google') {
      return <Globe size={20} color="#4285f4" />;
    }
    return <Mail size={20} color="#0078d4" />;
  };

  const getProviderName = (provider: string) => {
    return provider.charAt(0).toUpperCase() + provider.slice(1);
  };

  return (
    <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e5e7eb', padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h3 style={{ fontSize: 16, fontWeight: 600, color: '#111827', margin: 0 }}>Connected Email Accounts</h3>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className="crm-btn crm-btn-ghost"
            onClick={() => handleConnect('google')}
            style={{ display: 'flex', alignItems: 'center', gap: 8, border: '1px solid #d1d5db', background: 'white' }}
          >
            <Globe size={16} color="#4285f4" />
            Connect Gmail
          </button>
          <button
            className="crm-btn crm-btn-ghost"
            onClick={() => handleConnect('microsoft')}
            style={{ display: 'flex', alignItems: 'center', gap: 8, border: '1px solid #d1d5db', background: 'white' }}
          >
            <Mail size={16} color="#0078d4" />
            Connect Outlook
          </button>
        </div>
      </div>

      {isLoading ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#6b7280' }}>
          Loading connected accounts...
        </div>
      ) : !accounts || accounts.length === 0 ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#6b7280', border: '1px dashed #d1d5db', borderRadius: 8 }}>
          <Mail size={32} color="#9ca3af" style={{ margin: '0 auto 12px' }} />
          <div style={{ fontSize: 14, color: '#374151', marginBottom: 4 }}>No connected email accounts</div>
          <div style={{ fontSize: 12, color: '#6b7280' }}>Connect your Gmail or Outlook account to send emails</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {accounts.map((account) => (
            <div
              key={account.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: 16,
                background: '#f9fafb',
                borderRadius: 8,
                border: '1px solid #e5e7eb',
              }}
            >
              <div style={{ width: 40, height: 40, borderRadius: 8, background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #e5e7eb' }}>
                {getProviderIcon(account.provider)}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 500, color: '#111827', marginBottom: 2 }}>
                  {account.email_address}
                </div>
                <div style={{ fontSize: 12, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 6 }}>
                  {getProviderName(account.provider)}
                  {account.is_primary && (
                    <span style={{ background: '#dbeafe', color: '#1d4ed8', fontSize: 10, fontWeight: 600, padding: '2px 6px', borderRadius: 4 }}>
                      Primary
                    </span>
                  )}
                </div>
              </div>
              <button
                className="crm-btn crm-btn-ghost"
                onClick={() => setShowDisconnectConfirm(account.id)}
                style={{ color: '#dc2626', padding: '6px 12px' }}
                title="Disconnect account"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Disconnect Confirmation Dialog */}
      {showDisconnectConfirm && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }}>
          <div style={{ background: 'white', borderRadius: 12, padding: 24, maxWidth: 400, width: '90%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{ width: 40, height: 40, borderRadius: 50, background: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <AlertCircle size={20} color="#dc2626" />
              </div>
              <div>
                <h4 style={{ fontSize: 16, fontWeight: 600, color: '#111827', margin: 0 }}>Disconnect Email Account</h4>
                <p style={{ fontSize: 13, color: '#6b7280', margin: '4px 0 0' }}>
                  Are you sure you want to disconnect this email account? You won't be able to send emails from it.
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
              <button
                className="crm-btn crm-btn-secondary"
                onClick={() => setShowDisconnectConfirm(null)}
                disabled={disconnectAccount.isPending}
              >
                Cancel
              </button>
              <button
                className="crm-btn"
                onClick={() => handleDisconnect(showDisconnectConfirm)}
                disabled={disconnectAccount.isPending}
                style={{ background: '#dc2626', color: 'white' }}
              >
                {disconnectAccount.isPending ? 'Disconnecting...' : 'Disconnect'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
