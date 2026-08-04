import { useEffect, useState } from 'react';
import { Loader2, AlertCircle, RefreshCw, Save, Building2, Globe, Key, Palette, Percent, Users, Copy, RefreshCw as Rotate, Shield, CheckCircle2 } from 'lucide-react';
import { usePermission } from '@/hooks/usePermission';
import { settingsApi } from '@/api/settings';
import type { TenantSettingsUpdate } from '@/types/settings';
import { toast } from 'sonner';

const TABS = ['Company', 'Tax', 'Branding', 'API Keys', 'Integrations', 'Lead Assignment'] as const;
type Tab = typeof TABS[number];

const TAB_ICONS: Record<Tab, React.ReactNode> = {
  Company:          <Building2 size={15} />,
  Tax:              <Percent size={15} />,
  Branding:         <Palette size={15} />,
  'API Keys':       <Key size={15} />,
  Integrations:     <Globe size={15} />,
  'Lead Assignment':<Users size={15} />,
};

export function SettingsPage() {
  const canRead  = usePermission('settings:read');
  const canWrite = usePermission('settings:write');

  const [activeTab, setActiveTab] = useState<Tab>('Company');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(1);

  // API Keys state
  const [apiKey, setApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [regeneratingKey, setRegeneratingKey] = useState(false);

  // Form state
  const [companyName, setCompanyName] = useState('');
  const [currency, setCurrency]       = useState('USD');
  const [timezone, setTimezone]       = useState('UTC');
  const [taxRate, setTaxRate]         = useState('');
  const [primaryColor, setPrimaryColor] = useState('#2563eb');
  const [logoUrl, setLogoUrl]         = useState('');

  const fetchSettings = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await settingsApi.get();
      const s = res.data;
      setVersion(s.version);
      setCompanyName(s.company_name ?? '');
      setCurrency(s.currency ?? 'USD');
      setTimezone(s.timezone ?? 'UTC');
      setTaxRate(s.tax_rate != null ? String(s.tax_rate) : '');
      // Branding
      const brand = (s.branding ?? {}) as Record<string, any>;
      setPrimaryColor(brand.primary_color ?? '#2563eb');
      setLogoUrl(brand.logo_url ?? '');
    } catch (e: any) {
      setError(e?.response?.data?.message ?? 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const fetchApiKey = async () => {
    try {
      const res = await settingsApi.getApiKey();
      setApiKey(res.data.api_key || '');
    } catch {
      // silently fail — API key may not be provisioned yet
    }
  };

  useEffect(() => { 
    if (canRead) {
      fetchSettings();
      fetchApiKey();
    }
  }, [canRead]);

  const handleSave = async () => {
    if (!canWrite) return toast.error('You do not have permission to update settings.');
    setSaving(true);
    try {
      const payload: TenantSettingsUpdate = {
        company_name: companyName || undefined,
        currency,
        timezone,
        tax_rate: taxRate ? parseFloat(taxRate) : undefined,
        branding: {
          primary_color: primaryColor,
          logo_url: logoUrl,
        },
      };
      const res = await settingsApi.update(payload, version);
      setVersion(res.data.version);
      toast.success('Settings saved successfully');
    } catch (e: any) {
      if (e?.response?.status === 409) {
        toast.error('Settings were updated by someone else. Please refresh and retry.');
        fetchSettings();
      } else {
        toast.error(e?.response?.data?.message ?? 'Failed to save settings');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCopyApiKey = () => {
    navigator.clipboard.writeText(apiKey);
    toast.success('API key copied to clipboard');
  };

  const handleRegenerateApiKey = async () => {
    if (!confirm('Are you sure you want to regenerate your API key? This will invalidate the old key immediately.')) return;
    
    setRegeneratingKey(true);
    try {
      const res = await settingsApi.regenerateApiKey();
      setApiKey(res.data.api_key);
      toast.success('API key regenerated successfully');
    } catch (error) {
      toast.error('Failed to regenerate API key');
    } finally {
      setRegeneratingKey(false);
    }
  };

  if (!canRead) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: '#6b7280' }}>
        <AlertCircle size={32} style={{ marginBottom: 12 }} />
        <div>You do not have permission to view settings.</div>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300, gap: 10, color: '#6b7280' }}>
        <Loader2 size={20} className="animate-spin" /> Loading settings...
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, minHeight: 300, justifyContent: 'center' }}>
        <AlertCircle size={32} color="#dc2626" />
        <div style={{ color: '#374151', fontWeight: 600 }}>{error}</div>
        <button className="crm-btn crm-btn-ghost" onClick={fetchSettings}>
          <RefreshCw size={14} /> Retry
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="crm-page-header" style={{ marginBottom: 28 }}>
        <div>
          <h1 className="crm-page-title">Settings</h1>
          <p className="crm-page-subtitle">Manage your organisation's configuration and preferences.</p>
        </div>
        {canWrite && (
          <button className="crm-btn crm-btn-primary" onClick={handleSave} disabled={saving} style={{ gap: 7 }}>
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        )}
      </div>

      <div style={{ display: 'flex', gap: 24 }}>
        {/* ── Sidebar ────────────────────────────────────────────── */}
        <div style={{ width: 210, flexShrink: 0 }}>
          <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden', padding: 6 }}>
            {TABS.map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  width: '100%', textAlign: 'left', padding: '10px 12px', borderRadius: 8,
                  fontSize: 13, fontWeight: activeTab === tab ? 600 : 400,
                  background: activeTab === tab ? '#eff6ff' : 'transparent',
                  color: activeTab === tab ? '#2563eb' : '#4b5563',
                  border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 9,
                  transition: 'all 0.15s',
                }}
                onMouseEnter={e => { if (activeTab !== tab) e.currentTarget.style.background = '#f9fafb'; }}
                onMouseLeave={e => { if (activeTab !== tab) e.currentTarget.style.background = 'transparent'; }}
              >
                <span style={{ opacity: activeTab === tab ? 1 : 0.55 }}>{TAB_ICONS[tab]}</span>
                {tab}
              </button>
            ))}
          </div>
          {!canWrite && (
            <div style={{ marginTop: 12, padding: '10px 12px', background: '#fef3c7', borderRadius: 8, fontSize: 12, color: '#92400e', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Shield size={13} /> Read-only access
            </div>
          )}
        </div>

        {/* ── Content ────────────────────────────────────────────── */}
        <div style={{ flex: 1, background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
          <div style={{ padding: '18px 24px', borderBottom: '1px solid #f0f0f0', background: '#fafafa', display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb' }}>
              {TAB_ICONS[activeTab]}
            </div>
            <div>
              <h2 style={{ fontSize: 15, fontWeight: 700, color: '#111827', margin: 0 }}>{activeTab}</h2>
              <p style={{ fontSize: 12, color: '#6b7280', margin: 0 }}>
                {activeTab === 'Company' && 'Company name, currency and timezone'}
                {activeTab === 'Tax' && 'Default tax rate for invoices and quotations'}
                {activeTab === 'Branding' && 'Logo and primary colour'}
                {activeTab === 'API Keys' && 'Website integration API key'}
                {activeTab === 'Integrations' && 'OAuth email integrations'}
                {activeTab === 'Lead Assignment' && 'Automatic lead routing rules'}
              </p>
            </div>
          </div>
          <div style={{ padding: 28 }}>

            {activeTab === 'Company' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <FormRow label="Company Name">
                  <input className="crm-filter-input" style={inputStyle} value={companyName}
                    onChange={e => setCompanyName(e.target.value)} placeholder="Your company name" disabled={!canWrite} />
                </FormRow>
                <FormRow label="Currency">
                  <select className="crm-filter-select" style={inputStyle} value={currency}
                    onChange={e => setCurrency(e.target.value)} disabled={!canWrite}>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="INR">INR (₹)</option>
                    <option value="AUD">AUD (A$)</option>
                    <option value="CAD">CAD (C$)</option>
                  </select>
                </FormRow>
                <FormRow label="Timezone">
                  <select className="crm-filter-select" style={inputStyle} value={timezone}
                    onChange={e => setTimezone(e.target.value)} disabled={!canWrite}>
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">Eastern Time (US)</option>
                    <option value="America/Chicago">Central Time (US)</option>
                    <option value="America/Denver">Mountain Time (US)</option>
                    <option value="America/Los_Angeles">Pacific Time (US)</option>
                    <option value="Europe/London">London</option>
                    <option value="Europe/Paris">Paris / Berlin</option>
                    <option value="Asia/Kolkata">India (IST)</option>
                    <option value="Asia/Dubai">Dubai (GST)</option>
                    <option value="Asia/Tokyo">Tokyo (JST)</option>
                    <option value="Australia/Sydney">Sydney (AEST)</option>
                  </select>
                </FormRow>
              </div>
            )}


            {activeTab === 'Integrations' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                <div style={{ padding: 16, background: '#f9fafb', borderRadius: 8, border: '1px solid #e5e7eb' }}>
                  <h3 style={{ fontSize: 14, fontWeight: 600, color: '#111827', marginBottom: 12 }}>Email OAuth Integration</h3>
                  <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 16 }}>
                    Connect your Google or Microsoft account to enable email sync and sending through OAuth.
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 12, background: 'white', borderRadius: 6, border: '1px solid #e5e7eb' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 32, height: 32, borderRadius: 6, background: '#4285f4', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 600, fontSize: 12 }}>
                          G
                        </div>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>Google Workspace</div>
                          <div style={{ fontSize: 12, color: '#6b7280' }}>Gmail and Google Calendar sync</div>
                        </div>
                      </div>
                      <button className="crm-btn crm-btn-ghost" style={{ fontSize: 12 }} disabled={!canWrite}>
                        Connect Account
                      </button>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 12, background: 'white', borderRadius: 6, border: '1px solid #e5e7eb' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 32, height: 32, borderRadius: 6, background: '#00a4ef', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 600, fontSize: 12 }}>
                          M
                        </div>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>Microsoft 365</div>
                          <div style={{ fontSize: 12, color: '#6b7280' }}>Outlook and Teams integration</div>
                        </div>
                      </div>
                      <button className="crm-btn crm-btn-ghost" style={{ fontSize: 12 }} disabled={!canWrite}>
                        Connect Account
                      </button>
                    </div>
                  </div>
                </div>

                <div style={{ padding: 16, background: '#fffbeb', borderRadius: 8, border: '1px solid #fcd34d' }}>
                  <div style={{ fontSize: 13, color: '#92400e', marginBottom: 4 }}>
                    <strong>Note:</strong> OAuth integration requires configuring OAuth credentials in your provider's developer console.
                  </div>
                  <div style={{ fontSize: 12, color: '#b45309' }}>
                    Contact your administrator to set up OAuth client IDs and secrets.
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'API Keys' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                <div style={{ padding: 16, background: '#f9fafb', borderRadius: 8, border: '1px solid #e5e7eb' }}>
                  <h3 style={{ fontSize: 14, fontWeight: 600, color: '#111827', marginBottom: 12 }}>Website Integration API Key</h3>
                  <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 16 }}>
                    Use this API key to integrate your website forms with CRM.
                  </p>

                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <div style={{ flex: 1, position: 'relative' }}>
                      <input
                        type={showApiKey ? 'text' : 'password'}
                        readOnly
                        value={apiKey}
                        placeholder="Loading API key..."
                        style={{
                          width: '100%',
                          padding: '12px 16px',
                          fontSize: 13,
                          fontFamily: 'monospace',
                          border: '2px solid #e5e7eb',
                          borderRadius: 8,
                          background: 'white',
                          color: '#374151',
                        }}
                      />
                    </div>
                    <button
                      onClick={() => setShowApiKey(!showApiKey)}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 8,
                        border: '2px solid #e5e7eb',
                        background: 'white',
                        cursor: 'pointer',
                        fontSize: 12,
                        fontWeight: 500,
                        color: '#6b7280',
                      }}
                    >
                      {showApiKey ? 'Hide' : 'Show'}
                    </button>
                    <button
                      onClick={handleCopyApiKey}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 8,
                        border: '2px solid #3b82f6',
                        background: '#3b82f6',
                        cursor: 'pointer',
                        fontSize: 12,
                        fontWeight: 500,
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <Copy size={14} /> Copy
                    </button>
                    <button
                      onClick={handleRegenerateApiKey}
                      disabled={regeneratingKey || !canWrite}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 8,
                        border: '2px solid #dc2626',
                        background: '#dc2626',
                        cursor: canWrite ? 'pointer' : 'not-allowed',
                        fontSize: 12,
                        fontWeight: 500,
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        opacity: regeneratingKey ? 0.6 : 1,
                      }}
                    >
                      {regeneratingKey ? <Loader2 size={14} className="animate-spin" /> : <Rotate size={14} />} Regenerate
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'Tax' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <FormRow label="Default Tax Rate (%)" hint="Used as the default when creating invoices and quotations.">
                  <input type="number" className="crm-filter-input" style={{ ...inputStyle, maxWidth: 160 }}
                    value={taxRate} onChange={e => setTaxRate(e.target.value)}
                    min="0" max="100" step="0.01" placeholder="e.g. 18" disabled={!canWrite} />
                </FormRow>
              </div>
            )}

            {activeTab === 'Branding' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <FormRow label="Primary Colour">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input type="color" value={primaryColor} onChange={e => setPrimaryColor(e.target.value)}
                      disabled={!canWrite} style={{ width: 40, height: 36, border: '1px solid #d1d5db', borderRadius: 6, padding: 2, cursor: 'pointer' }} />
                    <input className="crm-filter-input" style={{ width: 120 }} value={primaryColor}
                      onChange={e => setPrimaryColor(e.target.value)} placeholder="#2563eb" disabled={!canWrite} />
                  </div>
                </FormRow>
                <FormRow label="Logo URL" hint="Public URL to your company logo (PNG/SVG recommended).">
                  <input className="crm-filter-input" style={inputStyle} value={logoUrl}
                    onChange={e => setLogoUrl(e.target.value)} placeholder="https://yourcompany.com/logo.png" disabled={!canWrite} />
                </FormRow>
                {logoUrl && (
                  <div>
                    <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 8 }}>Preview:</div>
                    <img src={logoUrl} alt="Logo preview" style={{ maxHeight: 60, border: '1px solid #e5e7eb', borderRadius: 6, padding: 8, background: '#f9fafb' }}
                      onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                  </div>
                )}
              </div>
            )}

            {activeTab === 'Lead Assignment' && (
              <div style={{ padding: '8px 0', color: '#6b7280', fontSize: 14, lineHeight: 1.8 }}>
                <p style={{ marginBottom: 16, color: '#374151', fontWeight: 500 }}>Lead assignment rules are managed via the Automations module.</p>
                <ul style={{ paddingLeft: 20, margin: 0 }}>
                  <li>Go to <strong>Automations</strong> in the sidebar</li>
                  <li>Create an automation with trigger <strong>Lead Created</strong></li>
                  <li>Add a <strong>Notify User</strong> action to alert the assigned team member</li>
                </ul>
                <a href="/automations" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 16, color: '#2563eb', fontWeight: 600, fontSize: 13, textDecoration: 'none' }}>
                  Go to Automations →
                </a>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '9px 12px',
  fontSize: 13,
  border: '1.5px solid #e5e7eb',
  borderRadius: 8,
  background: '#f9fafb',
  transition: 'border-color 0.15s',
};

function FormRow({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: hint ? 3 : 7 }}>{label}</label>
      {hint && <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 7 }}>{hint}</div>}
      {children}
    </div>
  );
}
