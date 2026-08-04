export const TRIGGERS = [
  { value: 'lead_created',        label: 'Lead Created',            icon: 'UserPlus',      entity: 'lead' },
  { value: 'lead_status_changed', label: 'Lead Status Changed',     icon: 'RefreshCw',     entity: 'lead' },
  { value: 'lead_assigned',       label: 'Lead Assigned',           icon: 'UserCheck',     entity: 'lead' },
  { value: 'deal_created',        label: 'Deal Created',            icon: 'Plus',          entity: 'deal' },
  { value: 'deal_stage_changed',  label: 'Deal Stage Changed',      icon: 'TrendingUp',    entity: 'deal' },
  { value: 'deal_won',            label: 'Deal Won',                icon: 'Trophy',        entity: 'deal' },
  { value: 'quotation_created',   label: 'Quotation Created',       icon: 'FileText',      entity: 'quotation' },
  { value: 'quotation_sent',      label: 'Quotation Sent',          icon: 'Send',          entity: 'quotation' },
  { value: 'quotation_accepted',  label: 'Quotation Accepted',      icon: 'CheckCircle',   entity: 'quotation' },
  { value: 'task_completed',      label: 'Task Completed',          icon: 'CheckCircle',   entity: 'task' },
  { value: 'task_overdue',        label: 'Task Overdue',            icon: 'AlertCircle',   entity: 'task' },
  { value: 'ticket_created',      label: 'Ticket Created',          icon: 'Ticket',        entity: 'ticket' },
  { value: 'sla_breached',        label: 'Ticket SLA Breached',     icon: 'Clock',         entity: 'ticket' },
  { value: 'invoice_created',     label: 'Invoice Created',         icon: 'FileText',      entity: 'invoice' },
  { value: 'invoice_overdue',     label: 'Invoice Overdue',         icon: 'AlertTriangle', entity: 'invoice' },
] as const;

export const LIVE_TRIGGERS: Set<string> = new Set([
  'lead_created',
  'lead_status_changed',
  'lead_assigned',
  'deal_created',
  'deal_stage_changed',
  'deal_won',
  'quotation_created',
  'quotation_sent',
  'quotation_accepted',
  'task_completed',
  'task_overdue',
  'ticket_created',
  'sla_breached',
  'invoice_created',
  'invoice_overdue',
]);

export const ENTITY_FIELDS: Record<string, { value: string; label: string; type: 'text' | 'number' | 'select'; options?: string[] }[]> = {
  lead: [
    { value: 'source', label: 'Source', type: 'select', options: ['Website', 'Referral', 'Cold Call', 'Social Media', 'Other'] },
    { value: 'status', label: 'Status', type: 'select', options: ['New', 'Contacted', 'Qualified', 'Lost'] },
    { value: 'score', label: 'Score', type: 'number' },
    { value: 'owner_id', label: 'Assigned To', type: 'select', options: [] },
  ],
  deal: [
    { value: 'stage', label: 'Stage', type: 'select', options: ['New', 'Contacted', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'] },
    { value: 'amount', label: 'Deal Amount', type: 'number' },
  ],
  quotation: [
    { value: 'status',       label: 'Status',        type: 'select', options: ['Draft', 'Sent', 'Accepted', 'Rejected', 'Expired'] },
    { value: 'total_amount', label: 'Total Amount',   type: 'number' },
    { value: 'customer_id',  label: 'Customer',       type: 'select', options: [] },
  ],
  task: [
    { value: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High'] },
    { value: 'assigned_to', label: 'Assigned To', type: 'select', options: [] },
  ],
  ticket: [
    { value: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High', 'Urgent'] },
  ],
  invoice: [
    { value: 'total_amount', label: 'Invoice Amount', type: 'number' },
  ],
};

export const OPERATORS = [
  { value: 'equals', label: 'equals' },
  { value: 'not_equals', label: 'does not equal' },
  { value: 'greater_than', label: 'is greater than' },
  { value: 'less_than', label: 'is less than' },
  { value: 'contains', label: 'contains' },
];

export const ACTION_TYPES = [
  { value: 'send_email',    label: 'Send Email',   icon: 'Mail' },
  { value: 'notify_user',   label: 'Notify User',  icon: 'Bell' },
] as const;

export const AUTOMATION_STATUSES = {
  success: { label: 'Success', color: '#10b981' },
  failed: { label: 'Failed', color: '#dc2626' },
  running: { label: 'Running', color: '#2563eb' },
  pending: { label: 'Pending', color: '#6b7280' },
  partial: { label: 'Partial', color: '#f59e0b' },
} as const;
