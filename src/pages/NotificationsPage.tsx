import { useState } from 'react';
import { Trash2, CheckCircle2, ClipboardList, FileText, Ticket, Bell, Info, Loader2 } from 'lucide-react';
import { useNotifications, useMarkAllAsRead } from '@/hooks/useNotifications';
import { useNavigate } from 'react-router-dom';
import { usePermission } from '@/hooks/usePermission';
import { notificationsApi } from '@/api/notifications';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { NotificationResponse, NotificationType } from '@/types/notification';

const getNotificationIcon = (type: NotificationType) => {
  switch (type) {
    case 'task_assigned':
      return ClipboardList;
    case 'ticket_assigned':
      return Ticket;
    case 'invoice_overdue':
      return FileText;
    case 'automation_trigger':
      return Bell;
    case 'mention':
      return Info;
    default:
      return Bell;
  }
};

const getNotificationColor = (type: NotificationType) => {
  switch (type) {
    case 'task_assigned':
      return { color: '#2563eb', bg: '#eff6ff' };
    case 'ticket_assigned':
      return { color: '#7c3aed', bg: '#f5f3ff' };
    case 'invoice_overdue':
      return { color: '#dc2626', bg: '#fef2f2' };
    case 'automation_trigger':
      return { color: '#059669', bg: '#ecfdf5' };
    case 'mention':
      return { color: '#d97706', bg: '#fffbeb' };
    default:
      return { color: '#4b5563', bg: '#f3f4f6' };
  }
};

const formatTime = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  return date.toLocaleDateString();
};

export function NotificationsPage() {
  const canRead = usePermission('notifications:read');
  const canWrite = usePermission('notifications:write');
  const { data: notificationsData, isLoading, error, refetch } = useNotifications();
  const markAllAsRead = useMarkAllAsRead();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [filterType, setFilterType] = useState<'all' | 'unread' | 'mention' | 'system'>('all');

  if (isLoading) return <div style={{ padding: 48, textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: '#6b7280' }}><Loader2 size={18} className="animate-spin" /> Loading notifications...</div>;
  if (error) return <div style={{ padding: 48, textAlign: 'center' }}>Error loading notifications</div>;

  if (!canRead) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '16px', padding: '24px' }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Access Denied</h2>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, textAlign: 'center', maxWidth: '400px' }}>
          You do not have permission to access Notifications. Please contact your administrator.
        </p>
      </div>
    );
  }

  const allNotifications = notificationsData?.data || [];

  const notifications = allNotifications.filter(n => {
    if (filterType === 'unread') return !n.is_read;
    if (filterType === 'mention') return n.type === 'mention';
    if (filterType === 'system') return n.type === 'automation_trigger';
    return true;
  });

  const handleMarkAllAsRead = () => {
    markAllAsRead.mutate();
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationsApi.markAsRead(id);
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to mark as read');
    }
  };

  const handleViewDetails = async (notif: NotificationResponse) => {
    if (!notif.is_read) {
      try {
        await notificationsApi.markAsRead(notif.id);
        queryClient.invalidateQueries({ queryKey: ['notifications'] });
      } catch (error: any) {
        toast.error(error.response?.data?.message || 'Failed to mark as read');
      }
    }
    if (notif.action_url) {
      navigate(notif.action_url);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="crm-page-header" style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="crm-page-title">Notifications</h1>
          <p className="crm-page-subtitle">Manage your alerts and updates.</p>
        </div>
        {canWrite && (
          <button 
            className="crm-btn crm-btn-primary" 
            onClick={handleMarkAllAsRead}
            disabled={markAllAsRead.isPending}
          >
            {markAllAsRead.isPending ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />} Mark All as Read
          </button>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '250px 1fr', gap: 24 }}>
        {/* Left Sidebar */}
        <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e5e7eb', padding: '12px' }}>
          {[
            { key: 'all' as const,     label: 'All Notifications', count: allNotifications.length,                          countBg: '#111827' },
            { key: 'unread' as const,  label: 'Unread',            count: allNotifications.filter(n => !n.is_read).length,  countBg: '#dc2626' },
            { key: 'mention' as const, label: 'Mentions',          count: allNotifications.filter(n => n.type === 'mention').length, countBg: '#7c3aed' },
            { key: 'system' as const,  label: 'System',            count: allNotifications.filter(n => n.type === 'automation_trigger').length, countBg: '#6b7280' },
          ].map(item => (
            <button
              key={item.key}
              onClick={() => setFilterType(item.key)}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '10px 12px', borderRadius: 6, marginBottom: 4, cursor: 'pointer', width: '100%',
                background: filterType === item.key ? '#f3f4f6' : 'transparent',
                border: 'none', textAlign: 'left',
              }}
            >
              <span style={{ fontSize: 13, fontWeight: filterType === item.key ? 600 : 500, color: filterType === item.key ? '#111827' : '#4b5563' }}>
                {item.label}
              </span>
              {item.count > 0 && (
                <span style={{ background: item.countBg, color: 'white', fontSize: 11, fontWeight: 600, padding: '2px 6px', borderRadius: 10 }}>
                  {item.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Notification List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {notifications.length === 0 ? (
            <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e5e7eb', padding: '60px 24px', textAlign: 'center' }}>
              <Bell size={48} color="#9ca3af" style={{ marginBottom: 16 }} />
              <h3 style={{ fontSize: 18, fontWeight: 600, color: '#111827', margin: '0 0 8px 0' }}>No notifications yet</h3>
              <p style={{ fontSize: 14, color: '#6b7280', margin: 0 }}>You're all caught up! New notifications will appear here.</p>
            </div>
          ) : (
            notifications.map((notif) => {
              const Icon = getNotificationIcon(notif.type);
              const { color, bg } = getNotificationColor(notif.type);
              return (
                <div key={notif.id} style={{ 
                  background: 'white', 
                  borderRadius: 8, 
                  border: '1px solid',
                  borderColor: !notif.is_read ? '#bfdbfe' : '#e5e7eb',
                  boxShadow: !notif.is_read ? 'inset 4px 0 0 #2563eb' : 'none',
                  padding: '20px 24px',
                  display: 'flex', gap: 16, alignItems: 'flex-start'
                }}>
                  <div style={{ width: 40, height: 40, borderRadius: '50%', background: bg, color: color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={20} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                      <h3 style={{ fontSize: 15, fontWeight: 600, color: '#111827', margin: 0 }}>{notif.type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                        <span style={{ fontSize: 12, color: '#6b7280' }}>{formatTime(notif.created_at)}</span>
                        {!notif.is_read && (
                          <CheckCircle2 
                            size={16} 
                            color="#9ca3af" 
                            style={{ cursor: 'pointer' }} 
                            onClick={() => handleMarkAsRead(notif.id)}
                          />
                        )}
                      </div>
                    </div>
                    <p style={{ fontSize: 13.5, color: '#4b5563', lineHeight: 1.5, marginBottom: !notif.is_read && notif.action_url ? 12 : 0 }}>{notif.message}</p>
                    {notif.action_url && (
                      <div 
                        style={{ fontSize: 13, fontWeight: 600, color: '#2563eb', cursor: 'pointer' }}
                        onClick={() => handleViewDetails(notif)}
                      >
                        View Details
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
