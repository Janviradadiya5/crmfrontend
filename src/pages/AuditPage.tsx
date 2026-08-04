import { useState, useEffect } from 'react';
import { Filter, Activity, Loader2, AlertCircle, RefreshCw, ChevronDown, ChevronRight } from 'lucide-react';
import { useAuditLogs } from '@/hooks/useAudit';
import { usePermission } from '@/hooks/usePermission';
import { toast } from 'sonner';

interface AuditLog {
  id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  before_state: Record<string, unknown> | null;
  after_state: Record<string, unknown> | null;
  performed_by: string | null;
  created_at: string;
}

const ACTION_COLORS: Record<string, { bg: string; color: string }> = {
  CREATE: { bg: '#ecfdf5', color: '#059669' },
  UPDATE: { bg: '#eff6ff', color: '#2563eb' },
  DELETE: { bg: '#fef2f2', color: '#dc2626' },
  MERGE:  { bg: '#fef3c7', color: '#d97706' },
};

export function AuditPage() {
  const canRead = usePermission('audit:read');
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const pageSize = 50;

  useEffect(() => { setPage(1); }, [actionFilter, entityFilter]);

  const queryParams = {
    skip: (page - 1) * pageSize,
    limit: pageSize,
    ...(actionFilter ? { action: actionFilter } : {}),
    ...(entityFilter ? { entity_type: entityFilter } : {}),
  };

  const { data, isLoading, error, refetch } = useAuditLogs(queryParams);
  const logs: AuditLog[] = data?.data ?? [];
  const total = data?.meta?.total ?? 0;
  const totalPages = Math.ceil(total / pageSize);

  if (!canRead) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: '#6b7280' }}>
        <AlertCircle size={32} style={{ marginBottom: 12, margin: '0 auto 12px', display: 'block' }} />
        <div style={{ fontWeight: 600 }}>You do not have permission to view audit logs.</div>
      </div>
    );
  }

  return (
    <div>
      <div className="crm-page-header" style={{ marginBottom: 24 }}>
        <div>
          <h1 className="crm-page-title">Audit Logs</h1>
          <p className="crm-page-subtitle">Track and monitor all system activities and data changes.</p>
        </div>
      </div>

      <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
        {/* Filter bar */}
        <div style={{ padding: '16px 24px', borderBottom: '1px solid #e5e7eb', display: 'flex', gap: 12, alignItems: 'center', background: '#f9fafb', flexWrap: 'wrap' }}>
          <select className="crm-filter-select" value={actionFilter} onChange={e => setActionFilter(e.target.value)}>
            <option value="">All Actions</option>
            <option value="CREATE">Create</option>
            <option value="UPDATE">Update</option>
            <option value="DELETE">Delete</option>
            <option value="MERGE">Merge</option>
          </select>
          <select className="crm-filter-select" value={entityFilter} onChange={e => setEntityFilter(e.target.value)}>
            <option value="">All Entities</option>
            {['Lead', 'Customer', 'Deal', 'Invoice', 'Quotation', 'Ticket', 'Company', 'Contact', 'User'].map(e => (
              <option key={e} value={e}>{e}</option>
            ))}
          </select>
          <button className="crm-btn crm-btn-ghost" onClick={() => refetch()}>
            <RefreshCw size={13} />
          </button>
        </div>

        {isLoading ? (
          <div style={{ padding: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: '#6b7280' }}>
            <Loader2 size={18} className="animate-spin" /> Loading audit logs…
          </div>
        ) : error ? (
          <div style={{ padding: 40, textAlign: 'center' }}>
            <AlertCircle size={28} color="#dc2626" style={{ marginBottom: 8, display: 'block', margin: '0 auto 8px' }} />
            <div style={{ color: '#374151', marginBottom: 12 }}>Failed to load audit logs</div>
            <button className="crm-btn crm-btn-ghost" onClick={() => refetch()}><RefreshCw size={14} /> Retry</button>
          </div>
        ) : logs.length === 0 ? (
          <div style={{ padding: 60, textAlign: 'center', color: '#6b7280', fontSize: 13 }}>
            No audit log entries found for the selected filters.
          </div>
        ) : (
          <table className="crm-table">
            <thead>
              <tr>
                <th style={{ width: 32, paddingLeft: 24 }} />
                <th>TIMESTAMP</th>
                <th>ENTITY</th>
                <th>ACTION</th>
                <th>PERFORMED BY</th>
                <th style={{ paddingRight: 24 }}>ENTITY ID</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(log => {
                const ac = ACTION_COLORS[log.action] ?? { bg: '#f3f4f6', color: '#4b5563' };
                const isExpanded = expandedId === log.id;
                return (
                  <>
                    <tr key={log.id} style={{ cursor: 'pointer' }} onClick={() => setExpandedId(isExpanded ? null : log.id)}>
                      <td style={{ paddingLeft: 24, color: '#9ca3af' }}>
                        {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </td>
                      <td style={{ fontSize: 12.5, color: '#4b5563', whiteSpace: 'nowrap' }}>
                        {log.created_at ? new Date(log.created_at).toLocaleString() : '—'}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 24, height: 24, borderRadius: '50%', background: '#f3f4f6', color: '#4b5563', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 600 }}>
                            {log.entity_type?.[0]}
                          </div>
                          <span style={{ fontSize: 13.5, fontWeight: 500, color: '#111827' }}>{log.entity_type}</span>
                        </div>
                      </td>
                      <td>
                        <span style={{ background: ac.bg, color: ac.color, padding: '2px 8px', borderRadius: 4, fontSize: 12, fontWeight: 600 }}>
                          {log.action}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#111827' }}>
                          {log.performed_by ? (
                            <>
                              <div className="crm-avatar" style={{ width: 22, height: 22, fontSize: 10 }}>
                                {log.performed_by.charAt(0).toUpperCase()}
                              </div>
                              <span style={{ fontFamily: 'monospace', fontSize: 12 }}>{log.performed_by.slice(0, 8)}…</span>
                            </>
                          ) : (
                            <>
                              <div style={{ width: 22, height: 22, borderRadius: '50%', background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Activity size={11} color="#6b7280" />
                              </div>
                              <span style={{ color: '#9ca3af', fontSize: 12 }}>System</span>
                            </>
                          )}
                        </div>
                      </td>
                      <td style={{ paddingRight: 24, fontSize: 12, color: '#6b7280', fontFamily: 'monospace' }}>
                        {log.entity_id?.slice(0, 12)}…
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr key={`${log.id}-expanded`}>
                        <td colSpan={6} style={{ paddingLeft: 56, paddingRight: 24, paddingBottom: 16, background: '#fafafa' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                            {log.before_state && (
                              <div>
                                <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', marginBottom: 6 }}>Before</div>
                                <pre style={{ fontSize: 11, background: '#f3f4f6', padding: 10, borderRadius: 6, overflow: 'auto', maxHeight: 150, margin: 0 }}>
                                  {JSON.stringify(log.before_state, null, 2)}
                                </pre>
                              </div>
                            )}
                            {log.after_state && (
                              <div>
                                <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', marginBottom: 6 }}>After</div>
                                <pre style={{ fontSize: 11, background: '#f3f4f6', padding: 10, borderRadius: 6, overflow: 'auto', maxHeight: 150, margin: 0 }}>
                                  {JSON.stringify(log.after_state, null, 2)}
                                </pre>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>
        )}

        {/* Pagination */}
        {!isLoading && logs.length > 0 && (
          <div style={{ padding: '12px 20px', borderTop: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ fontSize: 13, color: '#6b7280' }}>Showing {Math.min((page - 1) * pageSize + 1, total)}–{Math.min(page * pageSize, total)} of {total}</div>
            <div style={{ display: 'flex', gap: 4 }}>
              <button className="crm-pagination-btn" onClick={() => page > 1 && setPage(p => p - 1)} disabled={page === 1}>‹</button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(n => (
                <button key={n} className={`crm-pagination-btn ${n === page ? 'active' : ''}`} onClick={() => setPage(n)}>{n}</button>
              ))}
              {totalPages > 5 && <span style={{ padding: '0 4px', color: '#6b7280' }}>…</span>}
              <button className="crm-pagination-btn" onClick={() => page < totalPages && setPage(p => p + 1)} disabled={page >= totalPages}>›</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
