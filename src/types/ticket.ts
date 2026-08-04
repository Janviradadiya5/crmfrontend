export type TicketStatus = 'Open' | 'In Progress' | 'Waiting Customer' | 'Resolved' | 'Closed';
export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface TicketReplyResponse {
  id: string;
  ticket_id: string;
  reply_text: string;
  is_internal_note: boolean;
  author_id: string;
  tenant_id: string;
  created_at: string;
  version: number;
}

export interface TicketResponse {
  id: string;
  ticket_number: string;
  customer_id: string | null;
  subject: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  assigned_to: string | null;
  resolution_time_minutes: number | null;
  sla_due_date: string | null;
  sla_breached: boolean;
  tenant_id: string;
  created_at: string;
  updated_at: string;
  version: number;
  replies: TicketReplyResponse[];
}

export interface TicketCreate {
  subject: string;
  description: string;
  priority?: TicketPriority;
  customer_id?: string;
  assigned_to?: string;
}

export type TicketUpdate = Partial<TicketCreate> & {
  status?: TicketStatus;
};
