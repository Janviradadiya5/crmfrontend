import { Bell, CheckCircle2, Clock, FileText, Ticket, ClipboardList, Zap, Info, X } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifications, useMarkAllAsRead } from '@/hooks/useNotifications';
import { notificationsApi } from '@/api/notifications';
import { useQueryClient } from '@tanstack/react-query';

const TYPE_CONFIG: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  task_assigned:     { icon: ClipboardList, color: '#2563eb', bg: '#eff6ff' },
  ticket_assigned:   { icon: Ticket,        color: '#7c3aed', bg: '#f5f3ff' },
  invoice_overdue:   { icon: FileText,      color: '#dc2626', bg: '#fef2f2' },
  automation_trigger:{ icon: Zap,           color: '#059669', bg: '#ecfdf5' },
  mention:           { icon: Info,          color: '#d97706', bg: '#fffbeb' },
};

function timeAgo(d: string) {
  const diff = Date.now() - new Date(d).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export function NotificationBell() {
  const { data, isLoading } = useNotifications();
  const markAll = useMarkAllAsRead();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const qc = useQueryClient();

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const notifications = data?.data || [];
  const unread = notifications.filter(n => !n.is_read);
  const unreadCount = unread.length;

  const handleClick = async (n: any) => {
    setIsOpen(false);
    if (!n.is_read) {
      try { await notificationsApi.markAsRead(n.id); qc.invalidateQueries({ queryKey: ['notifications'] }); } catch {}
    }
    if (n.action_url) navigate(n.action_url);
  };

  const handleMarkAll = () => markAll.mutate();

  const displayed = notifications.slice(0, 8);

  return (
    <div style={{ position: 'relative' }} ref={dropdownRef}>
      {/* Bell button */}
      <button
        onClick={() => setIsOpen(o => !o)}
        style={{ position: 'relative', background: 'none', border: 'none', cursor: 'pointer', padding: 6, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280', transition: 'background 0.15s' }}
        onMouseEnter={e => { e.currentTarget.style.background = '#f3f4f6'; e.currentTarget.style.color = '#111827'; }}
        onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = '#6b7280'; }}
        aria-label="Notifications"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span style={{ position: 'absolute', top: 0, right: 0, minWidth: 18, height: 18, background: '#dc2626', color: 'white', fontSize: 10, fontWeight: 800, borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 3px', border: '2px solid white', lineHeight: 1 }}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div style={{ position: 'fixed', top: 56, right: 12, width: 360, background: 'white', borderRadius: 14, boxShadow: '0 12px 40px rgba(0,0,0,0.16)', border: '1px solid #e5e7eb', zIndex: 9999, overflow: 'hidden', maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>

          {/* Header */}
          <div style={{ padding: '14px 18px', borderBottom: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#fafafa' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Bell size={16} color="#374151" />
              <span style={{ fontWeight: 700, fontSize: 14, color: '#111827' }}>Notifications</span>
              {unreadCount > 0 && (
                <span style={{ background: '#dc2626', color: 'white', fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 10 }}>{unreadCount}</span>
              )}
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {unreadCount > 0 && (
                <button onClick={handleMarkAll} disabled={markAll.isPending} style={{ fontSize: 11, fontWeight: 600, color: '#2563eb', background: 'none', border: 'none', cursor: 'pointer', padding: '3px 6px', borderRadius: 5 }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#eff6ff'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'none'; }}>
                  Mark all read
                </button>
              )}
              <button onClick={() => setIsOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 3, borderRadius: 5 }}>
                <X size={14} />
              </button>
            </div>
          </div>

          {/* List */}
          <div style={{ overflowY: 'auto', flex: 1 }}>
            {isLoading ? (
              <div style={{ padding: 32, textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>Loading…</div>
            ) : displayed.length === 0 ? (
              <div style={{ padding: '48px 24px', textAlign: 'center' }}>
                <Bell size={36} color="#d1d5db" style={{ margin: '0 auto 12px', display: 'block' }} />
                <div style={{ fontSize: 14, fontWeight: 600, color: '#374151', marginBottom: 4 }}>All caught up!</div>
                <div style={{ fontSize: 13, color: '#9ca3af' }}>No notifications right now.</div>
              </div>
            ) : (
              displayed.map(n => {
                const cfg = TYPE_CONFIG[n.type] ?? { icon: Bell, color: '#6b7280', bg: '#f3f4f6' };
                const Icon = cfg.icon;
                return (
                  <div key={n.id} onClick={() => handleClick(n)} style={{ display: 'flex', gap: 12, padding: '13px 18px', cursor: 'pointer', borderBottom: '1px solid #f3f4f6', background: n.is_read ? 'white' : '#fafbff', borderLeft: n.is_read ? 'none' : '3px solid #2563eb', transition: 'background 0.15s' }}
                    onMouseEnter={e => { e.currentTarget.style.background = '#f9fafb'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = n.is_read ? 'white' : '#fafbff'; }}>
                    <div style={{ width: 34, height: 34, borderRadius: 9, background: cfg.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                      <Icon size={16} color={cfg.color} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 2 }}>
                        {n.type.replace(/_/g, ' ')}
                      </div>
                      <div style={{ fontSize: 13, color: '#374151', lineHeight: 1.45, overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' as any }}>
                        {n.message}
                      </div>
                      <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 4, display: 'flex', alignItems: 'center', gap: 3 }}>
                        <Clock size={10} /> {timeAgo(n.created_at)}
                        {!n.is_read && <span style={{ marginLeft: 6, width: 6, height: 6, borderRadius: '50%', background: '#2563eb', display: 'inline-block' }} />}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div style={{ padding: '11px 18px', borderTop: '1px solid #f0f0f0', background: '#fafafa', textAlign: 'center' }}>
            <button onClick={() => { setIsOpen(false); navigate('/notifications'); }}
              style={{ fontSize: 13, fontWeight: 600, color: '#2563eb', background: 'none', border: 'none', cursor: 'pointer' }}>
              View all notifications →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
