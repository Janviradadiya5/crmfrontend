import { useMemo, useState } from 'react';
import { Phone, Mail, Calendar, FileText, GitBranch, Settings, Clock, User } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useActivities, useCreateActivity } from '@/hooks/useActivities';
import { useUsers } from '@/hooks/useUsers';
import type { ActivityResponse, ActivityType } from '@/types/activity';

interface Props {
  entityType: 'Lead' | 'Customer' | 'Deal' | 'Ticket' | 'Company' | 'Contact';
  entityId: string;
}

const ACTIVITY_TYPE_OPTIONS: Array<{ value: ActivityType; label: string }> = [
  { value: 'Call', label: 'Call' },
  { value: 'Email', label: 'Email' },
  { value: 'Meeting', label: 'Meeting' },
  { value: 'Note', label: 'Note' },
  { value: 'StatusChange', label: 'StatusChange' },
  { value: 'System', label: 'System' },
];

const ACTIVITY_ICON: Record<string, React.ElementType> = {
  Call: Phone,
  Email: Mail,
  Meeting: Calendar,
  Note: FileText,
  StatusChange: GitBranch,
  System: Settings,
};

const ACTIVITY_COLORS: Record<string, { bg: string; fg: string }> = {
  Call: { bg: '#dbeafe', fg: '#1e40af' },
  Email: { bg: '#e0e7ff', fg: '#3730a3' },
  Meeting: { bg: '#fef3c7', fg: '#92400e' },
  Note: { bg: '#dcfce7', fg: '#166534' },
  StatusChange: { bg: '#fce7f3', fg: '#9d174d' },
  System: { bg: '#f3f4f6', fg: '#4b5563' },
};

function getRelativeTime(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();

  const seconds = Math.floor(diffMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return 'just now';
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  return date.toLocaleDateString();
}

export function ActivityTimeline({ entityType, entityId }: Props) {
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [isLogOpen, setIsLogOpen] = useState(false);
  const [newType, setNewType] = useState<ActivityType>('Note');
  const [newDescription, setNewDescription] = useState('');

  const { data: activitiesData, isLoading } = useActivities({
    related_to_type: entityType,
    related_to_id: entityId,
    ...(typeFilter ? { type: typeFilter } : {}),
  });
  const { mutate: createActivity, isPending: creating } = useCreateActivity();
  const { data: usersData } = useUsers({ skip: 0, limit: 200 });

  const activities = (activitiesData?.data ?? []) as ActivityResponse[];
  const users = usersData?.data ?? [];

  const userNameById = useMemo(() => {
    const map = new Map<string, string>();
    users.forEach((u: any) => {
      const name = [u.first_name, u.last_name].filter(Boolean).join(' ').trim();
      map.set(u.id, name || u.email || u.id);
    });
    return map;
  }, [users]);

  const handleLog = () => {
    if (!newDescription.trim()) return;

    createActivity(
      {
        type: newType,
        description: newDescription.trim(),
        related_to_type: entityType,
        related_to_id: entityId,
      },
      {
        onSuccess: () => {
          setNewDescription('');
          setNewType('Note');
          setIsLogOpen(false);
        },
      },
    );
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <select
            className="crm-filter-select"
            style={{ padding: '6px 12px', fontSize: 13 }}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="">All Types</option>
            {ACTIVITY_TYPE_OPTIONS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <button className="crm-btn crm-btn-primary" onClick={() => setIsLogOpen(true)} style={{ fontSize: 12, padding: '6px 12px' }}>
          + Log Activity
        </button>
      </div>

      {isLoading ? (
        <div style={{ padding: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: '#6b7280' }}>
          <Clock size={18} className="animate-spin" /> Loading activities...
        </div>
      ) : activities.length === 0 ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#6b7280' }}>No activities recorded yet.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {activities.map((activity) => {
            const Icon = ACTIVITY_ICON[activity.type] || FileText;
            const colors = ACTIVITY_COLORS[activity.type] || { bg: '#f3f4f6', fg: '#6b7280' };
            const performerName = activity.performed_by ? userNameById.get(activity.performed_by) : undefined;

            return (
              <div key={activity.id} style={{ display: 'flex', gap: 14, padding: 14, background: 'white', borderRadius: 8, border: '1px solid #e5e7eb' }}>
                <div style={{ flexShrink: 0 }}>
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: colors.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={18} color={colors.fg} />
                  </div>
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
                    <div style={{ fontWeight: 600, color: '#111827', fontSize: 13 }}>{activity.type}</div>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>{getRelativeTime(activity.created_at)}</div>
                  </div>

                  <div style={{ fontSize: 13, color: '#374151', marginTop: 4, whiteSpace: 'pre-wrap' }}>
                    {activity.description ?? '—'}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8, fontSize: 12, color: '#6b7280' }}>
                    <User size={12} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {performerName || 'Unknown'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog isOpen={isLogOpen} onClose={() => setIsLogOpen(false)} title="Log Activity" maxWidth="lg">
        <div style={{ padding: '16px 0' }} className="space-y-4">
          <div>
            <label htmlFor="activity-type" className="block text-sm font-medium text-gray-700 mb-2">
              Type
            </label>
            <Select id="activity-type" value={newType} onChange={(e) => setNewType(e.target.value as ActivityType)}>
              {ACTIVITY_TYPE_OPTIONS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label htmlFor="activity-description" className="block text-sm font-medium text-gray-700 mb-2">
              Note
            </label>
            <Textarea
              id="activity-description"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Add a note..."
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Button variant="secondary" onClick={() => setIsLogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleLog} disabled={!newDescription.trim() || creating}>
              {creating ? 'Saving...' : 'Log Activity'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
