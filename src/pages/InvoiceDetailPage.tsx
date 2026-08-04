import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, CreditCard, Calendar, DollarSign, Hash, RefreshCw, Clock, CheckCircle2, AlertTriangle, Download, Edit2, ChevronRight, Mail } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useInvoice, useGenerateInvoicePdf, useUpdateInvoice } from '@/hooks/useInvoices';
import { usePermission, useCurrency } from '@/hooks/usePermission';
import { useState } from 'react';
import { RecordPaymentDialog } from '@/components/modules/RecordPaymentDialog';
import { InvoiceFormDrawer } from '@/components/modules/InvoiceFormDrawer';
import { DocumentsTab } from '@/components/common/DocumentsTab';
import { useCustomerLabel, useQuotationLabel } from '@/hooks/useEntityLabel';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { toast } from 'sonner';
import { useMutation, useQuery } from '@tanstack/react-query';
import { emailsApi } from '@/api/emails';
import { invoicesApi } from '@/api/invoices';
import { useCustomer } from '@/hooks/useCustomers';
import { settingsApi } from '@/api/settings';

const statusConfig: Record<string, { bg: string; color: string; icon: React.ReactNode }> = {
  Draft:    { bg: '#f3f4f6', color: '#6b7280',  icon: <FileText size={14} /> },
  Sent:     { bg: '#eff6ff', color: '#2563eb',  icon: <ChevronRight size={14} /> },
  Paid:     { bg: '#ecfdf5', color: '#059669',  icon: <CheckCircle2 size={14} /> },
  Overdue:  { bg: '#fef2f2', color: '#dc2626',  icon: <AlertTriangle size={14} /> },
  Partial:  { bg: '#fef3c7', color: '#d97706',  icon: <Clock size={14} /> },
  Cancelled:{ bg: '#f3f4f6', color: '#6b7280',  icon: <FileText size={14} /> },
};

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ fontSize: 11, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</span>
      <span style={{ fontSize: 14, fontWeight: 500, color: '#111827' }}>{children}</span>
    </div>
  );
}

export function InvoiceDetailPage() {
  const canRead = usePermission('invoices:read');
  const canWrite = usePermission('invoices:write');
  const { currencySymbol } = useCurrency();
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: invoice, isLoading } = useInvoice(id || '');
  const { data: customer } = useCustomer(invoice?.customer_id ?? '');
  const generatePdf = useGenerateInvoicePdf();
  const updateInvoice = useUpdateInvoice(id || '');
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isEmailOpen, setIsEmailOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'documents'>('details');
  const [toEmail, setToEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [attachPdf, setAttachPdf] = useState(true);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');

  // Fetch tenant settings for company name
  const { data: tenantSettings } = useQuery({
    queryKey: ['tenant-settings'],
    queryFn: () => settingsApi.get(),
  });

  // Fetch email templates
  const { data: templatesData } = useQuery({
    queryKey: ['emailTemplates'],
    queryFn: () => emailsApi.listTemplates({ limit: 50 }),
  });
  const invoiceTemplate = templatesData?.data?.find((t: any) => t.name === 'Invoice Sent');

  const customerLabel = useCustomerLabel(invoice?.customer_id);
  const quotationLabel = useQuotationLabel(invoice?.quotation_id ?? undefined);

  const sendEmail = useMutation({
    mutationFn: (includePdf: boolean) => {
      // Map line items for email template
      const lineItems = invoice?.line_items?.map((item: any) => ({
        item_name: item.item_name_snapshot,
        quantity: item.quantity,
        unit_price: item.unit_price_snapshot,
        line_total: item.line_total,
      })) || [];
      
      const tvars: Record<string, unknown> = {
        first_name: customer?.first_name ?? 'Valued Customer',
        last_name: customer?.last_name ?? '',
        company_name: tenantSettings?.data?.company_name || '',
        invoice_number: invoice?.invoice_number ?? '',
        total_amount: Number(invoice?.total_amount ?? 0).toFixed(2),
        subtotal: Number(invoice?.subtotal ?? invoice?.total_amount ?? 0).toFixed(2),
        tax_amount_display: Number(invoice?.tax_amount ?? 0).toFixed(2),
        invoice_date: invoice?.created_at ? new Date(invoice.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '',
        due_date: invoice?.due_date ? new Date(invoice.due_date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'No due date',
        currency_symbol: currencySymbol,
        line_items: lineItems,
      };
      return emailsApi.send({
        to_email: toEmail,
        subject,
        body_html: selectedTemplateId ? '' : body,
        template_id: selectedTemplateId || undefined,
        template_vars: tvars,
        related_to_type: 'Invoice',
        related_to_id: invoice?.id,
        include_generated_pdf: includePdf,
      });
    },
    onSuccess: async () => {
      toast.success('Email sent');
      setIsEmailOpen(false);
      // Update invoice status to 'Sent' after email is sent
      if (invoice?.status === 'Draft' && invoice?.version) {
        try {
          await invoicesApi.updateStatus(id || '', { status: 'Sent', expected_version: invoice.version });
          toast.success('Invoice status updated to Sent');
          window.location.reload();
        } catch (error: any) {
          console.error('Failed to update invoice status:', error);
          toast.error(error?.response?.data?.detail || 'Failed to update invoice status');
        }
      }
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to send email'),
  });

  const openEmail = () => {
    setToEmail(customer?.email ?? '');
    setSubject(`Invoice ${invoice?.invoice_number ?? ''} — ${currencySymbol}${Number(invoice?.total_amount ?? 0).toFixed(2)}`);
    setBody('');
    setIsEmailOpen(true);
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, gap: 10, color: '#6b7280' }}>
        <RefreshCw size={18} className="animate-spin" /> Loading invoice…
      </div>
    );
  }

  if (!canRead) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '16px', padding: '24px' }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Access Denied</h2>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, textAlign: 'center', maxWidth: '400px' }}>
          You do not have permission to access Invoices. Please contact your administrator.
        </p>
      </div>
    );
  }

  if (!invoice) return null;

  const balanceDue = (invoice.total_amount || 0) - (invoice.amount_paid || 0);
  const isFullyPaid = invoice.status === 'Paid' || balanceDue <= 0;
  const paidPct = invoice.total_amount > 0 ? Math.min(100, Math.round((invoice.amount_paid / invoice.total_amount) * 100)) : 0;
  const sc = statusConfig[invoice.status] ?? statusConfig.Draft;

  const TABS = [
    { key: 'details' as const, label: 'Details' },
    { key: 'documents' as const, label: 'Documents' },
  ];

  return (
    <div>
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            className="crm-btn crm-btn-ghost"
            onClick={() => navigate('/invoices')}
            style={{ padding: '8px 12px', borderRadius: 8 }}
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h1 style={{ fontSize: 22, fontWeight: 700, color: '#111827', margin: 0 }}>
                {invoice.invoice_number}
              </h1>
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                fontSize: 12, fontWeight: 600, padding: '4px 10px', borderRadius: 20,
                background: sc.bg, color: sc.color,
              }}>
                {sc.icon} {invoice.status}
              </span>
            </div>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: '#6b7280' }}>
              Created {invoice.created_at ? new Date(invoice.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {canWrite && invoice.status === 'Draft' && (
            <button className="crm-btn crm-btn-ghost" onClick={openEmail} style={{ gap: 6 }}>
              <Mail size={14} /> Send
            </button>
          )}
          {canWrite && (
            <button
              className="crm-btn crm-btn-ghost"
              onClick={() => setIsEditOpen(true)}
              disabled={invoice.status !== 'Draft'}
              style={{ gap: 6 }}
            >
              <Edit2 size={14} /> Edit
            </button>
          )}
          {canWrite && !isFullyPaid && (
            <button className="crm-btn crm-btn-primary" onClick={() => setIsPaymentOpen(true)} style={{ gap: 6 }}>
              <CreditCard size={14} /> Record Payment
            </button>
          )}
        </div>
      </div>

      {/* ── Summary stat cards ──────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 28 }}>
        {[
          {
            label: 'Total Amount',
            value: `${currencySymbol}${Number(invoice.total_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
            icon: <DollarSign size={18} color="#2563eb" />, accent: '#eff6ff',
          },
          {
            label: 'Amount Paid',
            value: `${currencySymbol}${Number(invoice.amount_paid || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
            icon: <CheckCircle2 size={18} color="#059669" />, accent: '#ecfdf5',
          },
          {
            label: 'Balance Due',
            value: `${currencySymbol}${Number(balanceDue).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
            icon: <AlertTriangle size={18} color={balanceDue > 0 ? '#dc2626' : '#059669'} />,
            accent: balanceDue > 0 ? '#fef2f2' : '#ecfdf5',
          },
          {
            label: 'Payment Progress',
            value: `${paidPct}%`,
            icon: <CreditCard size={18} color="#7c3aed" />, accent: '#f5f3ff',
            extra: (
              <div style={{ marginTop: 8, height: 5, background: '#e5e7eb', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ width: `${paidPct}%`, height: '100%', background: paidPct === 100 ? '#059669' : '#7c3aed', borderRadius: 3, transition: 'width 0.6s' }} />
              </div>
            ),
          },
        ].map(card => (
          <div key={card.label} style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', padding: '18px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{card.label}</span>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: card.accent, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {card.icon}
              </div>
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#111827' }}>{card.value}</div>
            {card.extra}
          </div>
        ))}
      </div>

      {/* ── Tabs ───────────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: 0, borderBottom: '2px solid #e5e7eb', marginBottom: 24 }}>
        {TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{
              padding: '10px 22px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
              color: activeTab === tab.key ? '#2563eb' : '#6b7280',
              borderBottom: activeTab === tab.key ? '2px solid #2563eb' : '2px solid transparent',
              marginBottom: -2,
              background: 'none', border: 'none', transition: 'all 0.15s',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'details' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

          {/* ── Invoice info ──────────────────────────────────────────── */}
          <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText size={15} color="#2563eb" />
              <span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Invoice Details</span>
            </div>
            <div style={{ padding: '20px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <InfoRow label="Customer">
                {invoice.customer_id ? (
                  <Link to={`/customers/${invoice.customer_id}`} style={{ color: '#2563eb', textDecoration: 'none', fontWeight: 600 }}>
                    {customerLabel || invoice.customer_id}
                  </Link>
                ) : '—'}
              </InfoRow>
              <InfoRow label="Quotation">
                {invoice.quotation_id ? (
                  <Link to={`/quotations/${invoice.quotation_id}`} style={{ color: '#2563eb', textDecoration: 'none', fontWeight: 600 }}>
                    {quotationLabel || invoice.quotation_id}
                  </Link>
                ) : '—'}
              </InfoRow>
              <InfoRow label="Invoice #">
                <span style={{ fontFamily: 'monospace', fontSize: 13 }}>{invoice.invoice_number}</span>
              </InfoRow>
              <InfoRow label="Due Date">
                <span style={{ color: invoice.status === 'Overdue' ? '#dc2626' : '#111827' }}>
                  {invoice.due_date ? new Date(invoice.due_date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                </span>
              </InfoRow>
              <InfoRow label="Created">
                {invoice.created_at ? new Date(invoice.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
              </InfoRow>
              <InfoRow label="Last Updated">
                {invoice.updated_at ? new Date(invoice.updated_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
              </InfoRow>
              {invoice.recurrence_rule && (
                <>
                  <InfoRow label="Recurrence">
                    <span style={{ background: '#dbeafe', color: '#1e40af', padding: '2px 8px', borderRadius: 4, fontSize: 12, fontWeight: 600, textTransform: 'capitalize' }}>
                      {invoice.recurrence_rule}
                    </span>
                  </InfoRow>
                  <InfoRow label="Next Invoice">
                    {invoice.next_invoice_date ? new Date(invoice.next_invoice_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                  </InfoRow>
                </>
              )}
            </div>
          </div>

          {/* ── Totals breakdown ─────────────────────────────────────── */}
          <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 8 }}>
              <DollarSign size={15} color="#059669" />
              <span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Financial Summary</span>
            </div>
            <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { label: 'Subtotal', value: invoice.subtotal ?? invoice.total_amount, color: '#374151' },
                { label: 'Discount', value: -(invoice.discount_amount || 0), color: '#059669' },
                { label: 'Tax', value: invoice.tax_amount || 0, color: '#374151' },
              ].map(row => (
                <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, color: '#6b7280' }}>{row.label}</span>
                  <span style={{ fontSize: 13, fontWeight: 500, color: row.color }}>
                    {row.value < 0 ? '-' : ''}{currencySymbol}{Math.abs(Number(row.value)).toFixed(2)}
                  </span>
                </div>
              ))}
              <div style={{ borderTop: '2px solid #f3f4f6', paddingTop: 14, display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>Grand Total</span>
                <span style={{ fontSize: 16, fontWeight: 700, color: '#111827' }}>{currencySymbol}{Number(invoice.total_amount || 0).toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 13, color: '#6b7280' }}>Amount Paid</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#059669' }}>-{currencySymbol}{Number(invoice.amount_paid || 0).toFixed(2)}</span>
              </div>
              <div style={{ background: balanceDue > 0 ? '#fef2f2' : '#ecfdf5', borderRadius: 8, padding: '12px 16px', display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: balanceDue > 0 ? '#dc2626' : '#059669' }}>Balance Due</span>
                <span style={{ fontSize: 16, fontWeight: 700, color: balanceDue > 0 ? '#dc2626' : '#059669' }}>{currencySymbol}{Number(balanceDue).toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* ── Line items ─────────────────────────────────────────────── */}
          <div style={{ gridColumn: '1 / -1', background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Hash size={15} color="#7c3aed" />
              <span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Line Items</span>
              <span style={{ marginLeft: 'auto', fontSize: 12, color: '#9ca3af' }}>{invoice.line_items?.length ?? 0} item{(invoice.line_items?.length ?? 0) !== 1 ? 's' : ''}</span>
            </div>
            {(invoice.line_items?.length ?? 0) === 0 ? (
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
                  {invoice.line_items?.map((li: any, i: number) => (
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

          {/* ── Payments ───────────────────────────────────────────────── */}
          {(invoice.payments?.length ?? 0) > 0 && (
            <div style={{ gridColumn: '1 / -1', background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 8 }}>
                <CreditCard size={15} color="#059669" />
                <span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Payment History</span>
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ background: '#f9fafb' }}>
                  <tr>
                    {['Date', 'Amount', 'Method', 'Reference'].map((h, i) => (
                      <th key={h} style={{ padding: '10px 16px', fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', textAlign: i === 1 ? 'right' : 'left', borderBottom: '1px solid #e5e7eb' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {invoice.payments?.map((p: any, i: number) => (
                    <tr key={p.id ?? i} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '12px 16px', fontSize: 13, color: '#374151' }}>{p.payment_date ? new Date(p.payment_date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}</td>
                      <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 600, color: '#059669', textAlign: 'right' }}>{currencySymbol}{Number(p.amount ?? 0).toFixed(2)}</td>
                      <td style={{ padding: '12px 16px', fontSize: 13, color: '#374151' }}>{p.payment_method || '—'}</td>
                      <td style={{ padding: '12px 16px', fontSize: 13, color: '#6b7280', fontFamily: 'monospace' }}>{p.transaction_id || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
            {id ? <DocumentsTab entityType="Invoice" entityId={id} /> : null}
          </div>
        </div>
      )}

      {invoice && (
        <>
          <RecordPaymentDialog invoice={invoice} isOpen={isPaymentOpen} onClose={() => setIsPaymentOpen(false)} />
          <InvoiceFormDrawer
            isOpen={isEditOpen}
            onClose={() => setIsEditOpen(false)}
            initialData={{
              ...invoice,
              due_date: invoice.due_date || undefined,
              quotation_id: invoice.quotation_id || undefined,
              deal_id: invoice.deal_id || undefined,
              discount_amount: invoice.discount_amount?.toString(),
              recurrence_rule: (invoice.recurrence_rule === 'monthly' || invoice.recurrence_rule === 'weekly' || invoice.recurrence_rule === 'yearly')
                ? invoice.recurrence_rule : undefined,
              line_items: invoice.line_items?.map((item: any) => ({
                product_service_id: item.product_service_id || undefined,
                item_name: item.item_name_snapshot ?? '',
                quantity: item.quantity?.toString() ?? '1',
                unit_price: item.unit_price_snapshot?.toString() ?? '0',
                tax_rate: item.tax_rate_snapshot?.toString() ?? undefined,
              })),
            }}
            onSubmit={(data) => updateInvoice.mutate({ data, version: invoice.version }, { onSuccess: () => setIsEditOpen(false) })}
          />
          <Dialog isOpen={isEmailOpen} onClose={() => setIsEmailOpen(false)} title="Send Invoice to Customer">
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
                    Email will use the selected template with invoice number, total amount, due date.
                    {attachPdf && ' The invoice PDF will be attached.'}
                  </div>
                </div>
              ) : (
                <div style={{ padding: '12px 14px', background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 10, fontSize: 13, color: '#92400e' }}>
                  Please select an email template to proceed.
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '10px 14px', background: '#f9fafb', borderRadius: 8, border: '1px solid #e5e7eb' }}>
                <input type="checkbox" checked={attachPdf} onChange={(e) => setAttachPdf(e.target.checked)} id="attachPdf" style={{ width: 16, height: 16, accentColor: '#2563eb', cursor: 'pointer' }} />
                <label htmlFor="attachPdf" style={{ fontSize: 13, cursor: 'pointer', color: '#374151' }}>Attach PDF of invoice</label>
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <Button variant="secondary" onClick={() => setIsEmailOpen(false)} disabled={sendEmail.isPending}>Cancel</Button>
                <Button variant="primary" onClick={() => { if (!toEmail.trim()) return toast.error('Recipient email is required'); if (!selectedTemplateId) return toast.error('Please select an email template'); sendEmail.mutate(attachPdf); }} disabled={sendEmail.isPending}>
                  {sendEmail.isPending ? 'Sending…' : 'Send Invoice'}
                </Button>
              </div>
            </div>
          </Dialog>
        </>
      )}
    </div>
  );
}
