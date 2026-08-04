import { useState } from 'react';
import { Mail, Send, Paperclip, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { emailMessagesApi, type EmailMessageResponse } from '@/api/email-messages';
import { toast } from 'sonner';

interface EmailThreadProps {
  entityType: string;
  entityId: string;
  entityEmail?: string;
}

export function EmailThread({ entityType, entityId, entityEmail }: EmailThreadProps) {
  const qc = useQueryClient();
  const [isComposing, setIsComposing] = useState(false);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  const { data: messagesData, isLoading, error, refetch } = useQuery({
    queryKey: ['emailMessages', entityType, entityId],
    queryFn: () => emailMessagesApi.getByEntity(entityType, entityId),
    enabled: !!entityId,
  });

  const messages = messagesData?.data ?? [];

  const sendMessage = useMutation({
    mutationFn: (data: { subject: string; body_html: string; to_email: string }) =>
      emailMessagesApi.create({
        related_to_type: entityType,
        related_to_id: entityId,
        subject: data.subject,
        to_email: data.to_email,
        body_html: data.body_html,
      }),
    onSuccess: () => {
      toast.success('Email sent successfully');
      setIsComposing(false);
      setSubject('');
      setBody('');
      qc.invalidateQueries({ queryKey: ['emailMessages', entityType, entityId] });
    },
    onError: () => toast.error('Failed to send email'),
  });

  const handleSend = () => {
    if (!subject.trim() || !body.trim()) {
      return toast.error('Subject and body are required');
    }
    if (!entityEmail) {
      return toast.error('No email address available for this entity');
    }
    sendMessage.mutate({ subject, body_html: body, to_email: entityEmail });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Mail size={18} color="#6b7280" />
          <h3 style={{ fontSize: 15, fontWeight: 600, color: '#111827', margin: 0 }}>Email Thread</h3>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className="crm-btn crm-btn-ghost"
            style={{ padding: '6px 12px', fontSize: 12 }}
            onClick={() => refetch()}
            disabled={isLoading}
          >
            <RefreshCw size={12} /> Refresh
          </button>
          {!isComposing && (
            <button
              className="crm-btn crm-btn-primary"
              style={{ padding: '6px 12px', fontSize: 12 }}
              onClick={() => setIsComposing(true)}
            >
              <Send size={12} /> Compose
            </button>
          )}
        </div>
      </div>

      {/* Compose Form */}
      {isComposing && (
        <div style={{ padding: 16, background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
          <div style={{ marginBottom: 12 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: '#374151', marginBottom: 4 }}>
              To
            </label>
            <input
              className="crm-filter-input"
              style={{ width: '100%', background: 'white' }}
              value={entityEmail || ''}
              readOnly
            />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: '#374151', marginBottom: 4 }}>
              Subject
            </label>
            <input
              className="crm-filter-input"
              style={{ width: '100%', background: 'white' }}
              value={subject}
              onChange={e => setSubject(e.target.value)}
              placeholder="Email subject..."
            />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: '#374151', marginBottom: 4 }}>
              Message
            </label>
            <textarea
              style={{ width: '100%', minHeight: 120, border: '1px solid #d1d5db', borderRadius: 6, padding: '8px 10px', fontSize: 13, resize: 'vertical', outline: 'none' }}
              value={body}
              onChange={e => setBody(e.target.value)}
              placeholder="Write your message here..."
            />
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button
              className="crm-btn crm-btn-ghost"
              onClick={() => setIsComposing(false)}
            >
              Cancel
            </button>
            <button
              className="crm-btn crm-btn-primary"
              onClick={handleSend}
              disabled={sendMessage.isPending}
            >
              {sendMessage.isPending ? (
                <>
                  <Loader2 size={12} className="animate-spin" /> Sending...
                </>
              ) : (
                <>
                  <Send size={12} /> Send
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Email List */}
      {isLoading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40, gap: 10, color: '#6b7280' }}>
          <Loader2 size={18} className="animate-spin" /> Loading emails...
        </div>
      ) : error ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40, gap: 10, color: '#dc2626' }}>
          <AlertCircle size={18} /> Failed to load emails
        </div>
      ) : messages.length === 0 ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#6b7280', background: '#f9fafb', borderRadius: 8, border: '1px dashed #d1d5db' }}>
          <Mail size={32} color="#d1d5db" style={{ margin: '0 auto 12px', display: 'block' }} />
          <div style={{ fontSize: 13 }}>No emails sent yet</div>
          <div style={{ fontSize: 12, marginTop: 4 }}>Click "Compose" to send your first email</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {messages.map((message) => (
            <div
              key={message.id}
              style={{ padding: 16, background: 'white', borderRadius: 8, border: '1px solid #e5e7eb' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 600, color: '#6b7280' }}>
                    {message.from_email?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500, color: '#111827' }}>{message.from_email}</div>
                    <div style={{ fontSize: 11, color: '#6b7280' }}>
                      {new Date(message.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
                <span style={{
                  fontSize: 11, fontWeight: 500, padding: '2px 8px', borderRadius: 4,
                  background: message.status === 'sent' ? '#dcfce7' : '#f3f4f6',
                  color: message.status === 'sent' ? '#166534' : '#6b7280',
                  textTransform: 'capitalize'
                }}>
                  {message.status}
                </span>
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#111827', marginBottom: 8 }}>
                {message.subject}
              </div>
              <div
                style={{ fontSize: 13, color: '#374151', lineHeight: 1.5, maxHeight: 200, overflow: 'auto' }}
                dangerouslySetInnerHTML={{ __html: message.body_html || '' }}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
