import { useState, useEffect } from 'react';
import { Mail, X, Loader2 } from 'lucide-react';
import { useEmailTemplates } from '@/hooks/useEmails';
import { useSendEmail } from '@/hooks/useEmails';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';

interface SendEmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  toEmail: string;
  relatedEntity?: { type: string; id: string };
}

export function SendEmailModal({ isOpen, onClose, toEmail, relatedEntity }: SendEmailModalProps) {
  const { data: templatesData } = useEmailTemplates();
  const sendEmail = useSendEmail();
  
  const [templateId, setTemplateId] = useState('');
  const [to, setTo] = useState(toEmail);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setTemplateId('');
      setTo(toEmail);
      setSubject('');
      setBody('');
    }
  }, [isOpen, toEmail]);

  // Populate subject/body when template is selected
  useEffect(() => {
    if (templateId && templatesData?.data) {
      const template = templatesData.data.find((t: any) => t.id === templateId);
      if (template) {
        setSubject(template.subject || '');
        setBody(template.body_html || '');
      }
    }
  }, [templateId, templatesData]);

  const handleSend = () => {
    if (!to || !subject || !body) {
      return;
    }

    sendEmail.mutate(
      {
        to_email: to,
        subject,
        body_html: body,
        template_id: templateId || undefined,
        related_to_type: relatedEntity?.type,
        related_to_id: relatedEntity?.id,
      },
      {
        onSuccess: () => {
          onClose();
        },
      }
    );
  };

  const templates = templatesData?.data || [];

  return (
    <Dialog isOpen={isOpen} onClose={onClose} title="Send Email">
      <div style={{ padding: '20px 0' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* To */}
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
              To
            </label>
            <input
              type="email"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="recipient@example.com"
              style={{
                width: '100%',
                padding: '8px 12px',
                border: '1px solid #d1d5db',
                borderRadius: 6,
                fontSize: 14,
              }}
            />
          </div>

          {/* Template */}
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
              Template (optional)
            </label>
            <select
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px',
                border: '1px solid #d1d5db',
                borderRadius: 6,
                fontSize: 14,
              }}
            >
              <option value="">Select a template...</option>
              {templates.map((template: any) => (
                <option key={template.id} value={template.id}>
                  {template.name}
                </option>
              ))}
            </select>
          </div>

          {/* Subject */}
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
              Subject
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Email subject"
              style={{
                width: '100%',
                padding: '8px 12px',
                border: '1px solid #d1d5db',
                borderRadius: 6,
                fontSize: 14,
              }}
            />
          </div>

          {/* Body */}
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
              Body
            </label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Email body (HTML supported)"
              rows={8}
              style={{
                width: '100%',
                padding: '8px 12px',
                border: '1px solid #d1d5db',
                borderRadius: 6,
                fontSize: 14,
                fontFamily: 'monospace',
                resize: 'vertical',
              }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 24 }}>
          <Button variant="secondary" onClick={onClose} disabled={sendEmail.isPending}>
            Cancel
          </Button>
          <Button
            onClick={handleSend}
            disabled={!to || !subject || !body || sendEmail.isPending}
            style={{ display: 'flex', alignItems: 'center', gap: 8 }}
          >
            {sendEmail.isPending ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Mail size={14} />
                Send Email
              </>
            )}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
