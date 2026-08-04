export type TaskStatus = 'Pending' | 'In Progress' | 'Completed';
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface TaskResponse {
  id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  assigned_to: string | null;
  related_to_type: 'Lead' | 'Customer' | 'Deal' | 'Ticket' | null;
  related_to_id: string | null;
  parent_task_id: string | null;
  recurrence_rule: 'Daily' | 'Weekly' | 'Monthly' | null;
  tenant_id: string;
  created_at: string;
  updated_at: string;
  version: number;
}

export interface TaskCreate {
  title: string;
  description?: string;
  due_date?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  assigned_to?: string;
  related_to_type?: 'Lead' | 'Customer' | 'Deal' | 'Ticket';
  related_to_id?: string;
  parent_task_id?: string;
  recurrence_rule?: 'Daily' | 'Weekly' | 'Monthly';
}

export type TaskUpdate = Partial<TaskCreate>;
