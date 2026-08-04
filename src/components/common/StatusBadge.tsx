import { Badge } from '@/components/ui/Badge';

type StatusType = 
  | 'New' | 'Contacted' | 'Qualified' | 'Proposal' | 'Negotiation' | 'Won' | 'Lost'
  | 'Open' | 'Resolved' | 'Closed'
  | 'Draft' | 'Sent' | 'Paid' | 'Overdue' | 'Active' | 'Inactive';

interface StatusBadgeProps {
  status: StatusType | string;
  className?: string;
}

export function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  let variant: 'default' | 'success' | 'warning' | 'error' = 'default';

  switch (status.toLowerCase()) {
    case 'new':
    case 'open':
    case 'sent':
    case 'draft':
      variant = 'default';
      break;
    case 'won':
    case 'resolved':
    case 'paid':
    case 'active':
      variant = 'success';
      break;
    case 'contacted':
    case 'qualified':
    case 'proposal':
    case 'negotiation':
      variant = 'warning';
      break;
    case 'lost':
    case 'closed':
    case 'overdue':
    case 'inactive':
      variant = 'error';
      break;
  }

  return (
    <Badge variant={variant} className={className}>
      {status}
    </Badge>
  );
}
