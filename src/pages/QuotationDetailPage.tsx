import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, DollarSign, Calendar, Copy, Mail, Hash, CheckCircle2, XCircle, Clock, RefreshCw, Download, Edit2, Send } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { useQuotation, useUpdateQuotation, useGenerateQuotationPdf } from '@/hooks/useQuotations';
import { usePermission, useCurrency } from '@/hooks/usePermission';
import { toast } from 'sonner';
import { QuotationFormDrawer } from '@/components/modules/QuotationFormDrawer';
import { useCustomer } from '@/hooks/useCustomers';
import { useDeal } from '@/hooks/useDeals';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { emailsApi } from '@/api/emails';
import { DocumentsTab } from '@/components/common/DocumentsTab';
import { quotationsApi } from '@/api/quotations';
import { settingsApi } from '@/api/settings';

const statusConfig: Record<string, { bg: string; color: string; icon: React.ReactNode }> = {
  Draft:    { bg: '#f3f4f6', color: '#6b7280',  icon: <FileText size={13} /> },
  Sent:     { bg: '#eff6ff', color: '#2563eb',  icon: <Send size={13} /> },
  Accepted: { bg: '#ecfdf5', color: '#059669',  icon: <CheckCircle2 size={13} /> },
  Rejected: { bg: '#fef2f2', color: '#dc2626',  icon: <XCircle size={13} /> },
  Expired:  { bg: '#fef3c7', color: '#d97706',  icon: <Clock size={13} /> },
};

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ fontSize: 11, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</span>
      <span style={{ fontSize: 14, fontWeight: 500, color: '#111827' }}>{children}</span>
    </div>
  );
}

export function QuotationDetailPage() {
  const canRead = usePermission('quotations:read');
  const canWrite = usePermission('quotations:write');
  const { currencySymbol } = useCurrency();
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: quotation, isLoading } = useQuotation(id || '');
  const generatePdf = useGenerateQuotationPdf();
  const updateQuotation = useUpdateQuotation(id || '');
  const [isEditFormOpen, setIsEditFormOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'documents'>('details');
  const [isEmailOpen, setIsEmailOpen] = useState(false);

  const { data: customer } = useCustomer(quotation?.customer_id ?? '');
  const { data: deal } = useDeal(quotation?.deal_id ?? '');

  // Fetch tenant settings for company name
  const { data: tenantSettings } = useQuery({
    queryKey: ['tenant-settings'],
    queryFn: () => settingsApi.get(),
  });

  // ── Email template — must be at top level, BEFORE any early returns ──────
  const { data: templatesData } = useQuery({
    queryKey: ['emailTemplates'],
    queryFn: () => emailsApi.listTemplates({ limit: 50 }),
  });
  const quotationTemplate = templatesData?.data?.find((t: any) => t.name === 'Quotation Sent');

  const acceptanceLink = useMemo(() => {
    if (!quotation?.acceptance_token) return null;
    return `${window.location.origin}/quotations/accept/${quotation.acceptance_token}`;
  }, [quotation?.acceptance_token]);

  const [toEmail, setToEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [attachPdf, setAttachPdf] = useState(true);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');

  const sendEmail = useMutation({
    mutationFn: (includePdf: boolean) => {
      const baseUrl = window.location.origin;
      const acceptUrl  = quotation?.acceptance_token ? `${baseUrl}/quotations/accept/${quotation.acceptance_token}` : '';
      const declineUrl = quotation?.acceptance_token ? `${baseUrl}/quotations/accept/${quotation.acceptance_token}?action=decline` : '';
      
      // Map line items for email template
      const lineItems = quotation?.line_items?.map((item: any) => ({
        item_name: item.item_name_snapshot,
        quantity: item.quantity,
        unit_price: item.unit_price_snapshot,
        line_total: item.line_total,
      })) || [];
      
      const tvars: Record<string, unknown> = {
        first_name:          customer?.first_name ?? 'Valued Customer',
        last_name:           customer?.last_name ?? '',
        company_name:        tenantSettings?.data?.company_name || '',
        quotation_number:    quotation?.quotation_number ?? '',
        total_amount:        Number(quotation?.total_amount ?? 0).toFixed(2),
        subtotal:            Number(quotation?.subtotal ?? quotation?.total_amount ?? 0).toFixed(2),
        tax_amount_display:  Number(quotation?.tax_amount ?? 0).toFixed(2),
        expiry_date:         quotation?.valid_until
                               ? new Date(quotation.valid_until).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
                               : 'No expiry',
        issue_date:          new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
        valid_days:          '30',
        accept_link:         acceptUrl,
        decline_link:        declineUrl,
        currency_symbol:     currencySymbol,
        line_items:          lineItems,
      };
      return emailsApi.send({
        to_email: toEmail,
        subject,
        body_html: selectedTemplateId ? '' : body,
        template_id: selectedTemplateId || undefined,
        template_vars: tvars,
        related_to_type: 'Quotation',
        related_to_id: quotation?.id,
        include_generated_pdf: includePdf,
      });
    },
    onSuccess: async () => {
      toast.success('Email sent');
      setIsEmailOpen(false);
      // Update quotation status to 'Sent' after email is sent
      console.log('Current quotation status:', quotation?.status, 'Version:', quotation?.version);
      if (quotation?.status === 'Draft' && quotation?.version) {
        try {
          console.log('Updating quotation status to Sent...');
          await quotationsApi.updateStatus(id || '', 'Sent', quotation.version);
          toast.success('Quotation status updated to Sent');
          // Refresh quotation data
          window.location.reload();
        } catch (error: any) {
          console.error('Failed to update quotation status:', error);
          toast.error(error?.response?.data?.detail || 'Failed to update quotation status');
        }
      } else {
        console.log('Skipping status update - status is not Draft or version not available');
      }
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to send email'),
  });

  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, gap: 10, color: '#6b7280' }}>
        <RefreshCw size={18} className="animate-spin" /> Loading quotation…
      </div>
    );
  }

  if (!canRead) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '16px', padding: '24px' }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Access Denied</h2>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, textAlign: 'center', maxWidth: '400px' }}>
          You do not have permission to access Quotations. Please contact your administrator.
        </p>
      </div>
    );
  }

  if (!quotation) return null;

  const sc = statusConfig[quotation.status] ?? statusConfig.Draft;
  const canEdit = quotation.status === 'Draft' || quotation.status === 'Sent';

  const TABS = [
    { key: 'details' as const, label: 'Details' },
    { key: 'documents' as const, label: 'Documents' },
  ];

  const openEmail = () => {
    setToEmail(customer?.email ?? '');
    setSubject(`Quotation ${quotation.quotation_number ?? ''} — ${currencySymbol}${Number(quotation.total_amount ?? 0).toFixed(2)} (Action Required)`);
    setBody(''); // body will be rendered from template
    setIsEmailOpen(true);
  };

  return (
    <div>
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="crm-btn crm-btn-ghost" onClick={() => navigate('/quotations')} style={{ padding: '8px 12px', borderRadius: 8 }}>
            <ArrowLeft size={16} />
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h1 style={{ fontSize: 22, fontWeight: 700, color: '#111827', margin: 0 }}>{quotation.quotation_number ?? '—'}</h1>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, padding: '4px 10px', borderRadius: 20, background: sc.bg, color: sc.color }}>
                {sc.icon} {quotation.status}
              </span>
            </div>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: '#6b7280' }}>
              Created {quotation.created_at ? new Date(quotation.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {canWrite && (
            <button className="crm-btn crm-btn-ghost" onClick={openEmail} style={{ gap: 6 }}>
              <Mail size={14} /> Send
            </button>
          )}
          <button
            className="crm-btn crm-btn-ghost"
            onClick={() => {
              if (!acceptanceLink) return toast.error('No acceptance token available');
              navigator.clipboard.writeText(acceptanceLink).then(() => toast.success('Link copied')).catch(() => toast.error('Failed to copy'));
            }}
            style={{ gap: 6 }}
          >
            <Copy size={14} /> Copy Link
          </button>
          {canWrite && (
            <button className="crm-btn crm-btn-primary" onClick={() => setIsEditFormOpen(true)} disabled={!canEdit || updateQuotation.isPending} style={{ gap: 6 }}>
              <Edit2 size={14} /> {updateQuotation.isPending ? 'Saving…' : 'Edit'}
            </button>
          )}
        </div>
      </div>

      {/* ── Summary stat cards ──────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 28 }}>
        {[
          { label: 'Total Amount',    value: `${currencySymbol}${Number(quotation.total_amount ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, icon: <DollarSign size={18} color="#2563eb" />, accent: '#eff6ff' },
          { label: 'Discount',        value: `${currencySymbol}${Number(quotation.discount_amount ?? 0).toFixed(2)}`,  icon: <CheckCircle2 size={18} color="#059669" />, accent: '#ecfdf5' },
          { label: 'Tax',             value: `${currencySymbol}${Number(quotation.tax_amount ?? 0).toFixed(2)}`,       icon: <Hash size={18} color="#7c3aed" />, accent: '#f5f3ff' },
          { label: 'Valid Until',     value: quotation.valid_until ? new Date(quotation.valid_until).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'No expiry', icon: <Calendar size={18} color="#d97706" />, accent: '#fef3c7' },
        ].map(card => (
          <div key={card.label} style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', padding: '18px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{card.label}</span>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: card.accent, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{card.icon}</div>
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#111827' }}>{card.value}</div>
          </div>
        ))}
      </div>

      {/* ── Tabs ───────────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', borderBottom: '2px solid #e5e7eb', marginBottom: 24 }}>
        {TABS.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{
            padding: '10px 22px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
            color: activeTab === tab.key ? '#2563eb' : '#6b7280',
            borderBottom: activeTab === tab.key ? '2px solid #2563eb' : '2px solid transparent',
            marginBottom: -2, background: 'none', border: 'none', transition: 'all 0.15s',
          }}>{tab.label}</button>
        ))}
      </div>

      {activeTab === 'details' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

          {/* Quotation info */}
          <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText size={15} color="#2563eb" />
              <span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Quotation Details</span>
            </div>
            <div style={{ padding: 20, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <InfoRow label="Customer">
                {quotation.customer_id ? (
                  <Link to={`/customers/${quotation.customer_id}`} style={{ color: '#2563eb', textDecoration: 'none', fontWeight: 600 }}>
                    {customer ? `${customer.first_name} ${customer.last_name ?? ''}`.trim() : quotation.customer_id}
                  </Link>
                ) : '—'}
              </InfoRow>
              <InfoRow label="Deal">
                {quotation.deal_id ? (
                  <Link to={`/deals/${quotation.deal_id}`} style={{ color: '#2563eb', textDecoration: 'none', fontWeight: 600 }}>
                    {deal?.name ?? quotation.deal_id}
                  </Link>
                ) : '—'}
              </InfoRow>
              <InfoRow label="Quote Number">
                <span style={{ fontFamily: 'monospace', fontSize: 13 }}>{quotation.quotation_number}</span>
              </InfoRow>
              <InfoRow label="Status">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, padding: '3px 8px', borderRadius: 12, background: sc.bg, color: sc.color }}>
                  {sc.icon} {quotation.status}
                </span>
              </InfoRow>
              <InfoRow label="Valid Until">
                {quotation.valid_until ? new Date(quotation.valid_until).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'No expiry'}
              </InfoRow>
              <InfoRow label="Created">
                {quotation.created_at ? new Date(quotation.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
              </InfoRow>
            </div>
          </div>

          {/* Totals breakdown */}
          <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 8 }}>
              <DollarSign size={15} color="#059669" />
              <span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Financial Summary</span>
            </div>
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { label: 'Subtotal', value: quotation.subtotal ?? quotation.total_amount },
                { label: 'Discount', value: -(quotation.discount_amount || 0), color: '#059669' },
                { label: 'Tax',      value: quotation.tax_amount || 0 },
              ].map(row => (
                <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 13, color: '#6b7280' }}>{row.label}</span>
                  <span style={{ fontSize: 13, fontWeight: 500, color: row.color ?? '#374151' }}>
                    {Number(row.value) < 0 ? '-' : ''}{currencySymbol}{Math.abs(Number(row.value)).toFixed(2)}
                  </span>
                </div>
              ))}
              <div style={{ borderTop: '2px solid #f3f4f6', paddingTop: 14, display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>Grand Total</span>
                <span style={{ fontSize: 16, fontWeight: 700, color: '#111827' }}>{currencySymbol}{Number(quotation.total_amount ?? 0).toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Line items */}
          <div style={{ gridColumn: '1 / -1', background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Hash size={15} color="#7c3aed" />
              <span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Line Items</span>
              <span style={{ marginLeft: 'auto', fontSize: 12, color: '#9ca3af' }}>{quotation.line_items?.length ?? 0} item{(quotation.line_items?.length ?? 0) !== 1 ? 's' : ''}</span>
            </div>
            {(quotation.line_items?.length ?? 0) === 0 ? (
              <div style={{ padding: 40, textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>No line items</div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ background: '#f9fafb' }}>
                  <tr>
                    {['Item', 'Qty', 'Unit Price', 'Tax Rate', 'Total'].map((h, i) => (
                      <th key={h} style={{ padding: '10px 16px', fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', textAlign: i > 1 ? 'right' : 'left', borderBottom: '1px solid #e5e7eb' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {quotation.line_items?.map((li: any, i: number) => (
                    <tr key={li.id ?? i} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 500, color: '#111827' }}>{li.item_name_snapshot}</td>
                      <td style={{ padding: '12px 16px', fontSize: 13, color: '#374151' }}>{li.quantity}</td>
                      <td style={{ padding: '12px 16px', fontSize: 13, color: '#374151', textAlign: 'right' }}>{currencySymbol}{Number(li.unit_price_snapshot ?? 0).toFixed(2)}</td>
                      <td style={{ padding: '12px 16px', fontSize: 13, color: '#374151', textAlign: 'right' }}>{Math.round(Number(li.tax_rate_snapshot ?? 0) * 100)}%</td>
                      <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 600, color: '#111827', textAlign: 'right' }}>{currencySymbol}{Number(li.line_total ?? 0).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Acceptance link */}
          {acceptanceLink && (
            <div style={{ gridColumn: '1 / -1', background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <Copy size={14} color="#6b7280" />
                <span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Customer Acceptance Link</span>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <input readOnly value={acceptanceLink} style={{ flex: 1, padding: '8px 12px', fontSize: 13, border: '1px solid #e5e7eb', borderRadius: 8, background: '#f9fafb', color: '#374151', fontFamily: 'monospace' }} />
                <button className="crm-btn crm-btn-ghost" style={{ gap: 6, flexShrink: 0 }} onClick={() => navigator.clipboard.writeText(acceptanceLink).then(() => toast.success('Link copied'))}>
                  <Copy size={13} /> Copy
                </button>
              </div>
              <p style={{ fontSize: 12, color: '#9ca3af', margin: '8px 0 0' }}>Share this link with the customer to let them accept or decline the quotation.</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'documents' && (
        <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={15} color="#2563eb" />
            <span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Documents</span>
          </div>
          <div style={{ padding: 20 }}>
            {id ? <DocumentsTab entityType="Quotation" entityId={id} /> : null}
          </div>
        </div>
      )}

      <Dialog isOpen={isEmailOpen} onClose={() => setIsEmailOpen(false)} title="Send Quotation to Customer">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 8 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 7 }}>Recipient Email</label>
            <Input value={toEmail} onChange={(e) => setToEmail(e.target.value)} placeholder="customer@example.com" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 7 }}>Email Template</label>
            <select
              value={selectedTemplateId}
              onChange={(e) => setSelectedTemplateId(e.target.value)}
              style={{ width: '100%', padding: '8px 12px', fontSize: 13, border: '1px solid #e5e7eb', borderRadius: 8, background: 'white', color: '#374151' }}
            >
              <option value="">Select a template...</option>
              {templatesData?.data?.map((t: any) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
          {selectedTemplateId ? (
            <div style={{ padding: '14px 16px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, fontSize: 13, color: '#065f46', lineHeight: 1.6 }}>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>✓ Template selected</div>
              <div style={{ color: '#047857' }}>
                Email will use the selected template with quote number, total amount, valid until, Accept &amp; Decline buttons.
                {attachPdf && ' The quotation PDF will be attached.'}
              </div>
            </div>
          ) : (
            <div style={{ padding: '12px 14px', background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 10, fontSize: 13, color: '#92400e' }}>
              Please select an email template to proceed.
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '10px 14px', background: '#f9fafb', borderRadius: 8, border: '1px solid #e5e7eb' }}>
            <input type="checkbox" checked={attachPdf} onChange={(e) => setAttachPdf(e.target.checked)} id="attachPdf" style={{ width: 16, height: 16, accentColor: '#2563eb', cursor: 'pointer' }} />
            <label htmlFor="attachPdf" style={{ fontSize: 13, cursor: 'pointer', color: '#374151' }}>Attach PDF of quotation</label>
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setIsEmailOpen(false)} disabled={sendEmail.isPending}>Cancel</Button>
            <Button variant="primary" onClick={() => { if (!toEmail.trim()) return toast.error('Recipient email is required'); if (!selectedTemplateId) return toast.error('Please select an email template'); sendEmail.mutate(attachPdf); }} disabled={sendEmail.isPending}>
              {sendEmail.isPending ? 'Sending…' : 'Send Quotation'}
            </Button>
          </div>
        </div>
      </Dialog>

      <QuotationFormDrawer isOpen={isEditFormOpen} onClose={() => setIsEditFormOpen(false)} onSubmit={(data) => {
        if (!quotation?.version) return toast.error('Quotation version not available');
        updateQuotation.mutate({ data, version: quotation.version });
      }} initialData={quotation} />
    </div>
  );
}
