export type ActivityType = 'Call' | 'Email' | 'Meeting' | 'Note' | 'StatusChange' | 'TaskCreated' | 'System';

export type ActivityRelatedType = 'Lead' | 'Customer' | 'Deal' | 'Ticket' | 'Company' | 'Contact';

export interface ActivityResponse {
  id: string;
  tenant_id: string;
  type: ActivityType | string;
  description: string | null;
  related_to_type: ActivityRelatedType | string;
  related_to_id: string;
  performed_by: string;
  metadata_: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface ActivityCreate {
  type: ActivityType;
  description: string;
  related_to_type: ActivityRelatedType;
  related_to_id: string;
  metadata_?: Record<string, unknown> | null;
}
