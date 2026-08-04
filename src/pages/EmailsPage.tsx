import { useState } from 'react';
import { Plus, Mail, List, Edit2, Trash2, Loader2, AlertCircle, RefreshCw, Save, X, Download, CheckSquare, Square } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { emailsApi, type EmailTemplateResponse } from '@/api/emails';
import { usePermission } from '@/hooks/usePermission';
import { toast } from 'sonner';
import { ConnectedEmailAccounts } from '@/components/ConnectedEmailAccounts';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { DEFAULT_EMAIL_TEMPLATES, TEMPLATE_CATEGORIES, type DefaultTemplate } from '@/data/defaultEmailTemplates';

const TEMPLATE_AUDIENCE: Record<string, 'Customer' | 'Internal'> = {
  'Welcome New Lead':             'Customer',
  'Lead Assigned':                'Internal',
  'Lead Re-engagement':           'Customer',
  'Follow-Up After Meeting':      'Customer',
  'Deal Created':                 'Internal',
  'Deal Won — Congratulations':   'Customer',
  'Quotation Sent':               'Customer',
  'Quotation Accepted':           'Internal',
  'Invoice Created':              'Customer',
  'Invoice Due Reminder':         'Customer',
  'Invoice Payment Confirmation': 'Customer',
  'Support Ticket Opened':        'Customer',
  'Ticket Resolved':              'Customer',
  'Task Reminder':                'Internal',
};

const TABS = ['Templates', 'Connected Accounts'] as const;
type Tab = typeof TABS[number];

function useEmailTemplates() {
  return useQuery({
    queryKey: ['emailTemplates'],
    queryFn: () => emailsApi.listTemplates({ limit: 50 }),
  });
}

export function EmailsPage() {
  const canRead = usePermission('emails:read');
  const canWrite = usePermission('emails:write');
  const qc = useQueryClient();
  const { data, isLoading, error, refetch } = useEmailTemplates();
  const templates: EmailTemplateResponse[] = data?.data ?? [];
  const [activeTab, setActiveTab] = useState<Tab>('Templates');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState<EmailTemplateResponse | null>(null);

  const [selected, setSelected] = useState<EmailTemplateResponse | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [formName, setFormName] = useState('');
  const [formSubject, setFormSubject] = useState('');
  const [formBody, setFormBody] = useState('');
  const [saving, setSaving] = useState(false);

  const [showDefaultTemplates, setShowDefaultTemplates] = useState(false);
  const [seedingTemplates, setSeedingTemplates] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [previewTemplate, setPreviewTemplate] = useState<DefaultTemplate | null>(null);
  const [selectedTemplates, setSelectedTemplates] = useState<Set<string>>(new Set());

  const deleteTemplate = useMutation({
    mutationFn: (id: string) => emailsApi.deleteTemplate(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['emailTemplates'] });
      if (selected && (selected as any)._deleting) setSelected(null);
      toast.success('Template deleted');
    },
    onError: () => toast.error('Failed to delete template'),
  });

  const bulkDeleteTemplates = useMutation({
    mutationFn: (ids: string[]) => Promise.all(ids.map(id => emailsApi.deleteTemplate(id))),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['emailTemplates'] });
      setSelectedTemplates(new Set());
      toast.success('Templates deleted successfully');
    },
    onError: () => toast.error('Failed to delete templates'),
  });

  const openCreate = () => {
    setIsCreating(true);
    setSelected(null);
    setFormName('');
    setFormSubject('');
    setFormBody('');
  };

  const openEdit = (t: EmailTemplateResponse) => {
    setIsCreating(false);
    setSelected(t);
    setFormName(t.name);
    setFormSubject(t.subject);
    setFormBody(t.body_html);
  };

  const handleSave = async () => {
    if (!formName.trim() || !formSubject.trim() || !formBody.trim()) {
      return toast.error('Name, subject, and body are required');
    }
    setSaving(true);
    try {
      if (isCreating) {
        await emailsApi.createTemplate({ name: formName, subject: formSubject, body_html: formBody });
        toast.success('Template created');
      } else if (selected) {
        await emailsApi.updateTemplate(selected.id, { name: formName, subject: formSubject, body_html: formBody }, selected.version);
        toast.success('Template updated');
      }
      qc.invalidateQueries({ queryKey: ['emailTemplates'] });
      setIsCreating(false);
      setSelected(null);
    } catch (e: any) {
      if (e?.response?.status === 409) toast.error('Conflict: someone else updated this template. Please refresh.');
      else toast.error(e?.response?.data?.message ?? 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (t: EmailTemplateResponse) => {
    setTemplateToDelete(t);
    setShowDeleteDialog(true);
  };

  const confirmDelete = () => {
    if (templateToDelete) {
      deleteTemplate.mutate(templateToDelete.id);
    }
    setShowDeleteDialog(false);
    setTemplateToDelete(null);
  };

  const toggleSelectTemplate = (id: string) => {
    const newSet = new Set(selectedTemplates);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedTemplates(newSet);
  };

  const selectAllTemplates = () => {
    if (selectedTemplates.size === templates.length) {
      setSelectedTemplates(new Set());
    } else {
      setSelectedTemplates(new Set(templates.map(t => t.id)));
    }
  };

  const handleBulkDelete = () => {
    if (selectedTemplates.size > 0) {
      bulkDeleteTemplates.mutate(Array.from(selectedTemplates));
    }
  };

  const handleSeedDefaultTemplates = async () => {
    setSeedingTemplates(true);
    const existingNames = new Set(templates.map((t: EmailTemplateResponse) => t.name));
    const toCreate = DEFAULT_EMAIL_TEMPLATES.filter(t => !existingNames.has(t.name));
    if (toCreate.length === 0) {
      toast.info('All default templates are already loaded!');
      setSeedingTemplates(false);
      return;
    }
    let created = 0;
    for (const tmpl of toCreate) {
      try {
        await emailsApi.createTemplate({ name: tmpl.name, subject: tmpl.subject, body_html: tmpl.body_html });
        created++;
      } catch {
        // skip duplicates
      }
    }
    toast.success(`${created} default template${created !== 1 ? 's' : ''} loaded successfully!`);
    qc.invalidateQueries({ queryKey: ['emailTemplates'] });
    setSeedingTemplates(false);
    setShowDefaultTemplates(false);
  };

  const isPanelOpen = isCreating || selected !== null;

  if (error) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, minHeight: 300, justifyContent: 'center' }}>
      <AlertCircle size={32} color="#dc2626" />
      <div style={{ fontWeight: 600 }}>Failed to load templates</div>
      <button className="crm-btn crm-btn-ghost" onClick={() => refetch()}><RefreshCw size={14} /> Retry</button>
    </div>
  );

  if (!canRead) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '16px', padding: '24px' }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Access Denied</h2>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, textAlign: 'center', maxWidth: '400px' }}>
          You do not have permission to access Emails. Please contact your administrator.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="crm-page-header" style={{ marginBottom: 24 }}>
        <div>
          <h1 className="crm-page-title">Email Management</h1>
          <p className="crm-page-subtitle">Manage templates and connected email accounts.</p>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 32, borderBottom: '1px solid #e5e7eb', marginBottom: 32 }}>
        {TABS.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '0 4px 12px',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
              color: activeTab === tab ? '#2563eb' : '#6b7280',
              borderBottom: activeTab === tab ? '2px solid #2563eb' : '2px solid transparent',
              background: 'none',
              border: 'none',
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'Templates' && (
        <>
          <div className="crm-page-header" style={{ marginBottom: 24 }}>
            <div>
              <h2 className="crm-page-title" style={{ fontSize: 18 }}>Email Templates</h2>
              <p className="crm-page-subtitle">Manage and standardize your automated communication.</p>
            </div>
            {canWrite && (
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="crm-btn crm-btn-ghost"
                  onClick={() => setShowDefaultTemplates(true)}
                  style={{ fontSize: 13, padding: '8px 16px', border: '1px dashed #d1d5db' }}
                >
                  <Download size={14} style={{ marginRight: 6 }} /> Load Defaults
                </button>
                <button className="crm-btn crm-btn-primary" onClick={openCreate}>
                  <Plus size={14} /> Create Template
                </button>
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: isPanelOpen ? '1fr 420px' : '1fr', gap: 24 }}>
            {/* Template list */}
            <div>
              <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
                {isLoading ? (
                  <div style={{ padding: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: '#6b7280' }}>
                    <Loader2 size={18} className="animate-spin" /> Loading templates…
                  </div>
                ) : templates.length === 0 ? (
                  <div style={{ padding: 60, textAlign: 'center', color: '#6b7280' }}>
                    <Mail size={40} color="#d1d5db" style={{ margin: '0 auto 12px', display: 'block' }} />
                    <div style={{ fontWeight: 600, marginBottom: 8 }}>No templates yet</div>
                    <div style={{ fontSize: 13, marginBottom: 16 }}>Create your first email template to get started.</div>
                    {canWrite && (
                      <button className="crm-btn crm-btn-primary" onClick={openCreate}><Plus size={14} /> Create Template</button>
                    )}
                  </div>
                ) : (
                  <>
                    {selectedTemplates.size > 0 && (
                      <div style={{ padding: '12px 16px', background: '#fee2e2', borderBottom: '1px solid #fecaca', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 13, color: '#991b1b', fontWeight: 500 }}>
                          {selectedTemplates.size} template{selectedTemplates.size !== 1 ? 's' : ''} selected
                        </span>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button className="crm-btn crm-btn-ghost" onClick={() => setSelectedTemplates(new Set())} style={{ fontSize: 12, padding: '6px 12px' }}>Clear</button>
                          <button className="crm-btn crm-btn-primary" onClick={handleBulkDelete} disabled={bulkDeleteTemplates.isPending} style={{ fontSize: 12, padding: '6px 12px', background: '#dc2626' }}>
                            {bulkDeleteTemplates.isPending ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} style={{ marginRight: 4 }} />}
                            Delete Selected
                          </button>
                        </div>
                      </div>
                    )}
                    <table className="crm-table">
                    <thead>
                      <tr>
                        <th style={{ paddingLeft: 24, width: 40 }}>
                          <button onClick={selectAllTemplates} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}>
                            {selectedTemplates.size === templates.length ? <CheckSquare size={16} /> : <Square size={16} />}
                          </button>
                        </th>
                        <th style={{ paddingLeft: 8 }}>TEMPLATE NAME</th>
                        <th>SUBJECT LINE</th>
                        <th>LAST MODIFIED</th>
                        <th style={{ textAlign: 'right', paddingRight: 24 }}>ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {templates.map(t => (
                        <tr
                          key={t.id}
                          style={{ background: selected?.id === t.id ? '#f8faff' : selectedTemplates.has(t.id) ? '#eff6ff' : 'white', cursor: 'pointer' }}
                          onClick={() => openEdit(t)}
                        >
                          <td style={{ paddingLeft: 24 }} onClick={e => e.stopPropagation()}>
                            <button onClick={() => toggleSelectTemplate(t.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}>
                              {selectedTemplates.has(t.id) ? <CheckSquare size={16} color="#2563eb" /> : <Square size={16} />}
                            </button>
                          </td>
                          <td style={{ paddingLeft: 24 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <Mail size={16} color="#6b7280" />
                              <div>
                                <span style={{ fontSize: 13.5, fontWeight: 500, color: '#111827' }}>{t.name}</span>
                                {(() => {
                                  const aud = TEMPLATE_AUDIENCE[t.name];
                                  return aud === 'Customer'
                                    ? <span style={{ marginLeft: 8, fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 4, background: '#dbeafe', color: '#1e40af' }}>Customer</span>
                                    : aud === 'Internal'
                                    ? <span style={{ marginLeft: 8, fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 4, background: '#f3e8ff', color: '#6b21a8' }}>Internal</span>
                                    : null;
                                })()}
                              </div>
                            </div>
                          </td>
                          <td style={{ fontSize: 13, color: '#4b5563', maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {t.subject}
                          </td>
                          <td style={{ fontSize: 12, color: '#6b7280' }}>
                            {t.updated_at ? new Date(t.updated_at).toLocaleDateString() : '—'}
                          </td>
                          <td style={{ textAlign: 'right', paddingRight: 24 }} onClick={e => e.stopPropagation()}>
                            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                              <Edit2 size={14} color="#6b7280" style={{ cursor: 'pointer' }} onClick={() => openEdit(t)} />
                              <Trash2 size={14} color="#dc2626" style={{ cursor: 'pointer' }} onClick={() => handleDelete(t)} />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </>
                )}
              </div>
            </div>

            {/* Edit / Create panel */}
            {isPanelOpen && (
              <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e5e7eb', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2 style={{ fontSize: 15, fontWeight: 600, color: '#111827', margin: 0 }}>
                    {isCreating ? 'New Template' : 'Edit Template'}
                  </h2>
                  <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}
                    onClick={() => { setIsCreating(false); setSelected(null); }}>
                    <X size={18} />
                  </button>
                </div>

                <div style={{ padding: 20, flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Template Name *</label>
                    <input className="crm-filter-input" style={{ width: '100%' }} value={formName}
                      onChange={e => setFormName(e.target.value)} placeholder="e.g. Welcome Email" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Subject Line *</label>
                    <input className="crm-filter-input" style={{ width: '100%' }} value={formSubject}
                      onChange={e => setFormSubject(e.target.value)} placeholder="Welcome to {{company_name}}!" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                      Body HTML *
                      <span style={{ fontSize: 11, color: '#9ca3af', fontWeight: 400, marginLeft: 6 }}>
                        Use {'{{variable}}'} for Jinja2 placeholders
                      </span>
                    </label>
                    <textarea
                      style={{ width: '100%', minHeight: 220, border: '1px solid #d1d5db', borderRadius: 6, padding: '8px 10px', fontSize: 12, fontFamily: 'monospace', resize: 'vertical', outline: 'none' }}
                      value={formBody}
                      onChange={e => setFormBody(e.target.value)}
                      placeholder={'<p>Hi {{first_name}},</p>\n<p>Welcome aboard!</p>'}
                    />
                  </div>
                </div>

                <div style={{ padding: '14px 20px', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button className="crm-btn crm-btn-ghost" onClick={() => { setIsCreating(false); setSelected(null); }}>
                    Cancel
                  </button>
                  <button className="crm-btn crm-btn-primary" onClick={handleSave} disabled={saving}>
                    {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                    {saving ? 'Saving…' : 'Save Template'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === 'Connected Accounts' && (
        <ConnectedEmailAccounts />
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        title="Delete Template"
      >
        <div style={{ padding: '20px 0' }}>
          <p style={{ color: '#374151', marginBottom: 16 }}>
            Are you sure you want to delete template "{templateToDelete?.name}"? This action cannot be undone.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setShowDeleteDialog(false)}>Cancel</Button>
            <Button variant="secondary" className="bg-red-600 text-white hover:bg-red-700" onClick={confirmDelete}>Delete</Button>
          </div>
        </div>
      </Dialog>

      {/* Default Templates Modal */}
      {showDefaultTemplates && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div style={{ background: 'white', borderRadius: 16, width: '100%', maxWidth: 900, maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 25px 50px rgba(0,0,0,0.25)' }}>
            {/* Header */}
            <div style={{ padding: '24px 32px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#111827' }}>📬 Default Email Templates</h2>
                <p style={{ margin: '4px 0 0 0', fontSize: 13, color: '#6b7280' }}>{DEFAULT_EMAIL_TEMPLATES.length} professional templates ready to use — customize after loading</p>
              </div>
              <button onClick={() => setShowDefaultTemplates(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', padding: 8 }}>
                <X size={20} />
              </button>
            </div>

            {/* Category Filter */}
            <div style={{ padding: '16px 32px', borderBottom: '1px solid #f3f4f6', flexShrink: 0, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {TEMPLATE_CATEGORIES.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  style={{
                    padding: '6px 14px', borderRadius: 20, fontSize: 13, fontWeight: 500, cursor: 'pointer', border: 'none',
                    background: selectedCategory === cat ? '#2563eb' : '#f3f4f6',
                    color: selectedCategory === cat ? 'white' : '#374151',
                    transition: 'all 0.15s',
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Template List */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '20px 32px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {DEFAULT_EMAIL_TEMPLATES.filter(t => selectedCategory === 'All' || t.category === selectedCategory).map(tmpl => {
                const alreadyExists = templates.some((t: EmailTemplateResponse) => t.name === tmpl.name);
                return (
                  <div
                    key={tmpl.name}
                    style={{
                      border: alreadyExists ? '1px solid #d1fae5' : '1px solid #e5e7eb',
                      borderRadius: 10,
                      padding: '16px 20px',
                      background: alreadyExists ? '#f0fdf4' : 'white',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 16,
                      transition: 'all 0.15s',
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>{tmpl.name}</span>
                        <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 10, background: '#eff6ff', color: '#2563eb', fontWeight: 500 }}>
                          {tmpl.category}
                        </span>
                        {alreadyExists && (
                          <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 10, background: '#d1fae5', color: '#059669', fontWeight: 500 }}>
                            ✓ Loaded
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 2 }}>{tmpl.description}</div>
                      <div style={{ fontSize: 11, color: '#9ca3af', fontStyle: 'italic', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        Subject: {tmpl.subject}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                      <button
                        onClick={() => setPreviewTemplate(tmpl)}
                        style={{ padding: '6px 12px', borderRadius: 6, fontSize: 12, border: '1px solid #e5e7eb', background: 'white', cursor: 'pointer', color: '#374151' }}
                      >
                        Preview
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div style={{ padding: '16px 32px', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0, background: '#f9fafb' }}>
              <p style={{ margin: 0, fontSize: 13, color: '#6b7280' }}>
                Already loaded templates will be skipped automatically.
              </p>
              <div style={{ display: 'flex', gap: 12 }}>
                <button className="crm-btn crm-btn-ghost" onClick={() => setShowDefaultTemplates(false)} style={{ padding: '10px 20px' }}>
                  Cancel
                </button>
                <button
                  className="crm-btn crm-btn-primary"
                  onClick={handleSeedDefaultTemplates}
                  disabled={seedingTemplates}
                  style={{ padding: '10px 24px' }}
                >
                  {seedingTemplates ? (
                    <><Loader2 size={14} className="animate-spin" style={{ marginRight: 6 }} /> Loading...</>
                  ) : (
                    <><Download size={14} style={{ marginRight: 6 }} /> Load All Templates</>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Template Preview Modal */}
      {previewTemplate && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div style={{ background: 'white', borderRadius: 12, width: '100%', maxWidth: 700, maxHeight: '85vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 25px 50px rgba(0,0,0,0.3)' }}>
            <div style={{ padding: '16px 24px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{previewTemplate.name}</h3>
                <p style={{ margin: '2px 0 0 0', fontSize: 12, color: '#6b7280' }}>Subject: {previewTemplate.subject}</p>
              </div>
              <button onClick={() => setPreviewTemplate(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}><X size={18} /></button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
              <div
                dangerouslySetInnerHTML={{ __html: previewTemplate.body_html.replace(/\{\{(\w+)\}\}/g, '<span style="background:#fef3c7;padding:1px 4px;border-radius:3px;font-size:12px;color:#92400e;">{{$1}}</span>') }}
              />
            </div>
            <div style={{ padding: '12px 24px', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="crm-btn crm-btn-ghost" onClick={() => setPreviewTemplate(null)} style={{ padding: '8px 16px' }}>Close</button>
              <button
                className="crm-btn crm-btn-primary"
                onClick={() => {
                  setPreviewTemplate(null);
                  openCreate();
                  setFormName(previewTemplate.name);
                  setFormSubject(previewTemplate.subject);
                  setFormBody(previewTemplate.body_html);
                }}
                style={{ padding: '8px 16px' }}
              >
                <Edit2 size={13} style={{ marginRight: 6 }} /> Edit & Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
