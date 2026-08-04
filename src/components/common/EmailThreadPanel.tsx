import { useState } from 'react';
import { Mail, Clock, ChevronDown, ChevronUp, Loader2, AlertCircle } from 'lucide-react';
import { useEmailThread } from '@/hooks/useEmails';

interface EmailThreadPanelProps {
  contactId: string;
}

export function EmailThreadPanel({ contactId }: EmailThreadPanelProps) {
  const { data: threads, isLoading, error } = useEmailThread(contactId);
  const [expandedThreads, setExpandedThreads] = useState<Set<string>>(new Set());

  const toggleThread = (threadId: string) => {
    setExpandedThreads(prev => {
      const newSet = new Set(prev);
      if (newSet.has(threadId)) {
        newSet.delete(threadId);
      } else {
        newSet.add(threadId);
      }
      return newSet;
    });
  };

  if (isLoading) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: '#6b7280', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <Loader2 size={18} className="animate-spin" /> Loading email thread...
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <AlertCircle size={18} /> Failed to load email thread
      </div>
    );
  }

  if (!threads || threads.length === 0) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: '#6b7280' }}>
        <Mail size={32} color="#9ca3af" style={{ margin: '0 auto 12px' }} />
        <div style={{ fontSize: 14, color: '#374151', marginBottom: 4 }}>No email history</div>
        <div style={{ fontSize: 12, color: '#6b7280' }}>No emails have been exchanged with this contact</div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {threads.map((thread) => (
        <div
          key={thread.thread_id || thread.messages[0]?.id}
          style={{
            background: 'white',
            borderRadius: 8,
            border: '1px solid #e5e7eb',
            overflow: 'hidden',
          }}
        >
          {/* Thread Header */}
          <div
            style={{
              padding: 16,
              background: '#f9fafb',
              borderBottom: '1px solid #e5e7eb',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
            onClick={() => toggleThread(thread.thread_id || thread.messages[0]?.id)}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Mail size={18} color="#6b7280" />
              <div>
                <div style={{ fontSize: 14, fontWeight: 500, color: '#111827' }}>
                  {thread.subject}
                </div>
                <div style={{ fontSize: 12, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Clock size={12} />
                  {thread.last_sent_at
                    ? new Date(thread.last_sent_at).toLocaleString()
                    : 'No date'}
                  <span>•</span>
                  <span>{thread.message_count} message{thread.message_count !== 1 ? 's' : ''}</span>
                </div>
              </div>
            </div>
            {expandedThreads.has(thread.thread_id || thread.messages[0]?.id) ? (
              <ChevronUp size={18} color="#6b7280" />
            ) : (
              <ChevronDown size={18} color="#6b7280" />
            )}
          </div>

          {/* Thread Messages */}
          {expandedThreads.has(thread.thread_id || thread.messages[0]?.id) && (
            <div style={{ padding: 16 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {thread.messages
                  .slice()
                  .reverse()
                  .map((message) => (
                    <div
                      key={message.id}
                      style={{
                        padding: 12,
                        borderRadius: 8,
                        background: message.from_email ? '#f0fdf4' : '#f3f4f6',
                        border: '1px solid #e5e7eb',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          marginBottom: 8,
                          fontSize: 12,
                          color: '#6b7280',
                        }}
                      >
                        <span style={{ fontWeight: 500, color: '#374151' }}>
                          {message.from_email || 'Unknown'}
                        </span>
                        {message.sent_at && (
                          <span>{new Date(message.sent_at).toLocaleString()}</span>
                        )}
                      </div>
                      <div style={{ fontSize: 13, color: '#374151', lineHeight: 1.5 }}>
                        {message.subject}
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          color: '#6b7280',
                          marginTop: 4,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <span
                          style={{
                            padding: '2px 6px',
                            borderRadius: 4,
                            background: message.status === 'sent' ? '#dcfce7' : '#fef3c7',
                            color: message.status === 'sent' ? '#166534' : '#92400e',
                            fontSize: 10,
                            fontWeight: 600,
                            textTransform: 'capitalize',
                          }}
                        >
                          {message.status}
                        </span>
                        <span>→</span>
                        <span>{message.to_email}</span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
