export type NotificationType =
  | 'task_assigned'
  | 'ticket_assigned'
  | 'invoice_overdue'
  | 'automation_trigger'
  | 'mention'
  | 'info';

export interface NotificationResponse {
  id: string;
  user_id: string;
  type: NotificationType;
  message: string;
  action_url: string | null;
  is_read: boolean;
  tenant_id: string;
  created_at: string;
  version: number;
}
