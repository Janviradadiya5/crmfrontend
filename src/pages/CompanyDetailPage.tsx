import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, Globe, Phone, Mail, MapPin, TrendingUp, Users, Briefcase, RefreshCw, Edit2, Plus, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useCompany } from '@/hooks/useCompanies';
import { useContacts, useCreateContact } from '@/hooks/useContacts';
import { useDeals, useCreateDeal } from '@/hooks/useDeals';
import { useUsers } from '@/hooks/useUsers';
import { usePermission, useCurrency } from '@/hooks/usePermission';
import type { ContactCreate } from '@/types/contact';
import type { DealCreate } from '@/types/deal';
import { ContactFormDrawer } from '@/components/modules/ContactFormDrawer';
import { DealFormDrawer } from '@/components/modules/DealFormDrawer';
import { CompanyFormDrawer } from '@/components/modules/CompanyFormDrawer';
import { ActivityTimeline } from '@/components/common/ActivityTimeline';
import { DocumentsTab } from '@/components/common/DocumentsTab';

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ fontSize: 11, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</span>
      <span style={{ fontSize: 14, fontWeight: 500, color: '#111827' }}>{children || '—'}</span>
    </div>
  );
}

const TABS = [
  { key: 'details'   as const, label: 'Details',   icon: <Building2 size={13} /> },
  { key: 'documents' as const, label: 'Documents',  icon: <Briefcase size={13} /> },
  { key: 'activity'  as const, label: 'Activity',   icon: <TrendingUp size={13} /> },
];

export function CompanyDetailPage() {
  const canRead = usePermission('companies:read');
  const canWrite = usePermission('companies:write');
  const canDelete = usePermission('companies:delete');
  const { currencySymbol } = useCurrency();
  const { id } = useParams();
  const navigate = useNavigate();
  const [isContactFormOpen, setIsContactFormOpen] = useState(false);
  const [isDealFormOpen, setIsDealFormOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'documents' | 'activity'>('details');

  const { data: company, isLoading } = useCompany(id || '');
  const { data: contactsData, isLoading: isLoadingContacts } = useContacts({ company_id: id });
  const { data: dealsData, isLoading: isLoadingDeals } = useDeals({ company_id: id });
  const { data: usersData } = useUsers();
  const users = usersData?.data ?? [];

  const createContact = useCreateContact();
  const createDeal = useCreateDeal();

  const getOwnerName = (ownerId?: string) => {
    if (!ownerId) return null;
    const u = users.find((u: any) => u.id === ownerId);
    return u ? `${u.first_name} ${u.last_name}` : null;
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, gap: 10, color: '#6b7280' }}>
        <RefreshCw size={18} className="animate-spin" /> Loading company…
      </div>
    );
  }

  if (!canRead) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '16px', padding: '24px' }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Access Denied</h2>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, textAlign: 'center', maxWidth: '400px' }}>
          You do not have permission to access Companies. Please contact your administrator.
        </p>
      </div>
    );
  }

  if (!company) return <div style={{ padding: 40, textAlign: 'center', color: '#dc2626' }}>Company not found</div>;

  const contacts = contactsData?.data ?? [];
  const deals    = dealsData?.data ?? [];
  const totalDealValue = deals.reduce((s: number, d: any) => s + (d.amount || 0), 0);

  return (
    <div>
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="crm-btn crm-btn-ghost" onClick={() => navigate('/companies')} style={{ padding: '8px 12px', borderRadius: 8 }}>
            <ArrowLeft size={16} />
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: 'linear-gradient(135deg, #2563eb, #3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Building2 size={20} color="white" />
              </div>
              <div>
                <h1 style={{ fontSize: 22, fontWeight: 700, color: '#111827', margin: 0 }}>{company.name}</h1>
                {company.industry && (
                  <p style={{ margin: '2px 0 0', fontSize: 13, color: '#6b7280' }}>{company.industry}</p>
                )}
              </div>
            </div>
          </div>
        </div>
        {canWrite && (
          <button className="crm-btn crm-btn-primary" onClick={() => setIsEditOpen(true)} style={{ gap: 6 }}>
            <Edit2 size={14} /> Edit Company
          </button>
        )}
      </div>

      {/* ── Stat cards ──────────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 28 }}>
        {[
          { label: 'Contacts',        value: contacts.length,      icon: <Users size={18} color="#2563eb" />,    accent: '#eff6ff' },
          { label: 'Active Deals',    value: deals.length,         icon: <Briefcase size={18} color="#7c3aed" />, accent: '#f5f3ff' },
          { label: 'Total Deal Value',value: `${currencySymbol}${totalDealValue.toLocaleString('en-US', { maximumFractionDigits: 0 })}`, icon: <TrendingUp size={18} color="#059669" />, accent: '#ecfdf5' },
        ].map(card => (
          <div key={card.label} style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', padding: '18px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{card.label}</span>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: card.accent, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{card.icon}</div>
            </div>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#111827' }}>{isLoadingContacts || isLoadingDeals ? '—' : card.value}</div>
          </div>
        ))}
      </div>

      {/* ── Tabs ───────────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', borderBottom: '2px solid #e5e7eb', marginBottom: 24 }}>
        {TABS.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '10px 22px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
            color: activeTab === tab.key ? '#2563eb' : '#6b7280',
            borderBottom: activeTab === tab.key ? '2px solid #2563eb' : '2px solid transparent',
            marginBottom: -2, background: 'none', border: 'none', transition: 'all 0.15s',
          }}>
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'details' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Company info grid */}
          <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Building2 size={15} color="#2563eb" />
              <span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Company Information</span>
            </div>
            <div style={{ padding: 24, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24 }}>
              <InfoRow label="Industry">{company.industry}</InfoRow>
              <InfoRow label="Website">
                {company.website ? (
                  <a href={company.website} target="_blank" rel="noreferrer" style={{ color: '#2563eb', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>
                    {company.website.replace(/^https?:\/\//, '')} <ExternalLink size={12} />
                  </a>
                ) : '—'}
              </InfoRow>
              <InfoRow label="Owner">{getOwnerName(company.owner_id ?? undefined) || '—'}</InfoRow>

              <InfoRow label="Email">
                {company.email ? (
                  <a href={`mailto:${company.email}`} style={{ color: '#2563eb', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Mail size={12} /> {company.email}
                  </a>
                ) : '—'}
              </InfoRow>
              <InfoRow label="Phone">
                {company.phone ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Phone size={12} color="#6b7280" /> {company.phone}</span>
                ) : '—'}
              </InfoRow>
              <InfoRow label="Annual Revenue">
                {company.annual_revenue
                  ? `${currencySymbol}${company.annual_revenue.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
                  : '—'}
              </InfoRow>

              <div style={{ gridColumn: '1 / -1' }}>
                <InfoRow label="Address">
                  {company.address ? (
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <MapPin size={12} color="#6b7280" />
                      {[company.address.street, company.address.city, company.address.state, company.address.zip, company.address.country].filter(Boolean).join(', ')}
                    </span>
                  ) : '—'}
                </InfoRow>
              </div>
            </div>
          </div>

          {/* Contacts */}
          <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Users size={15} color="#2563eb" />
                <span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Contacts</span>
                <span style={{ fontSize: 12, color: '#9ca3af' }}>({contacts.length})</span>
              </div>
              <button className="crm-btn crm-btn-ghost" style={{ fontSize: 12, gap: 5 }} onClick={() => setIsContactFormOpen(true)}>
                <Plus size={13} /> Add Contact
              </button>
            </div>
            {isLoadingContacts ? (
              <div style={{ padding: 32, textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>Loading contacts…</div>
            ) : contacts.length === 0 ? (
              <div style={{ padding: 32, textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
                No contacts yet.{' '}
                <button style={{ color: '#2563eb', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13 }} onClick={() => setIsContactFormOpen(true)}>Add one</button>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ background: '#f9fafb' }}>
                  <tr>
                    {['Name', 'Job Title', 'Email', 'Phone'].map(h => (
                      <th key={h} style={{ padding: '10px 16px', fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', textAlign: 'left', borderBottom: '1px solid #e5e7eb' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {contacts.map((c: any) => (
                    <tr key={c.id} style={{ borderBottom: '1px solid #f3f4f6', cursor: 'pointer' }} onClick={() => navigate(`/contacts/${c.id}`)}>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 30, height: 30, borderRadius: '50%', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#2563eb', flexShrink: 0 }}>
                            {c.first_name?.[0]?.toUpperCase() ?? '?'}
                          </div>
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>{c.first_name} {c.last_name}</div>
                            {c.is_primary && <span style={{ fontSize: 10, background: '#dbeafe', color: '#1e40af', padding: '1px 5px', borderRadius: 3, fontWeight: 600 }}>Primary</span>}
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 13, color: '#6b7280' }}>{c.job_title || '—'}</td>
                      <td style={{ padding: '12px 16px' }}>
                        {c.email ? <a href={`mailto:${c.email}`} onClick={e => e.stopPropagation()} style={{ fontSize: 13, color: '#2563eb', textDecoration: 'none' }}>{c.email}</a> : <span style={{ fontSize: 13, color: '#9ca3af' }}>—</span>}
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 13, color: '#374151' }}>{c.phone || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Deals */}
          <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Briefcase size={15} color="#7c3aed" />
                <span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Deals</span>
                <span style={{ fontSize: 12, color: '#9ca3af' }}>({deals.length})</span>
              </div>
              <button className="crm-btn crm-btn-ghost" style={{ fontSize: 12, gap: 5 }} onClick={() => setIsDealFormOpen(true)}>
                <Plus size={13} /> Add Deal
              </button>
            </div>
            {isLoadingDeals ? (
              <div style={{ padding: 32, textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>Loading deals…</div>
            ) : deals.length === 0 ? (
              <div style={{ padding: 32, textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
                No deals yet.{' '}
                <button style={{ color: '#2563eb', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13 }} onClick={() => setIsDealFormOpen(true)}>Add one</button>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ background: '#f9fafb' }}>
                  <tr>
                    {['Deal Name', 'Amount', 'Stage', 'Probability'].map((h, i) => (
                      <th key={h} style={{ padding: '10px 16px', fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', textAlign: i === 1 ? 'right' : 'left', borderBottom: '1px solid #e5e7eb' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {deals.map((d: any) => (
                    <tr key={d.id} style={{ borderBottom: '1px solid #f3f4f6', cursor: 'pointer' }} onClick={() => navigate(`/deals/${d.id}`)}>
                      <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 600, color: '#111827' }}>{d.name}</td>
                      <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 600, color: '#059669', textAlign: 'right' }}>
                        {d.amount ? `${currencySymbol}${Number(d.amount).toLocaleString('en-US', { minimumFractionDigits: 0 })}` : '—'}
                      </td>
                      <td style={{ padding: '12px 16px' }}><StatusBadge status={d.stage} /></td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ flex: 1, height: 5, background: '#e5e7eb', borderRadius: 3, overflow: 'hidden' }}>
                            <div style={{ width: `${d.probability ?? 0}%`, height: '100%', background: '#7c3aed', borderRadius: 3 }} />
                          </div>
                          <span style={{ fontSize: 12, color: '#6b7280', flexShrink: 0 }}>{d.probability ?? 0}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {activeTab === 'documents' && (
        <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Briefcase size={15} color="#2563eb" />
            <span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Documents</span>
          </div>
          <div style={{ padding: 20 }}>
            <DocumentsTab entityType="company" entityId={id!} />
          </div>
        </div>
      )}

      {activeTab === 'activity' && (
        <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={15} color="#2563eb" />
            <span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Activity Timeline</span>
          </div>
          <div style={{ padding: 20 }}>
            <ActivityTimeline entityType="Company" entityId={id!} />
          </div>
        </div>
      )}

      <ContactFormDrawer isOpen={isContactFormOpen} onClose={() => setIsContactFormOpen(false)} onSubmit={(data: any) => createContact.mutate({ ...data, company_id: id })} initialData={{ company_id: id }} lockCompany={true} />
      <DealFormDrawer isOpen={isDealFormOpen} onClose={() => setIsDealFormOpen(false)} onSubmit={(data: any) => createDeal.mutate({ ...data, company_id: id })} initialData={{ company_id: id }} />
      <CompanyFormDrawer isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} mode="edit" initialData={company} />
    </div>
  );
}
