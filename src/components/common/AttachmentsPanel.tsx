import { useMemo, useState } from 'react';
import { Upload, Download, FileText, Image as ImageIcon, File, X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAttachments, useCreateAttachment, useDeleteAttachment, usePresignedUpload } from '@/hooks/useAttachments';
import { attachmentsApi } from '@/api/attachments';
import type { AttachmentResponse } from '@/types/attachment';
import { useUsers } from '@/hooks/useUsers';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';

interface Props {
  entityType: string;
  entityId: string;
}

const FILE_ICONS: Record<string, React.ElementType> = {
  'image/jpeg': ImageIcon,
  'image/jpg': ImageIcon,
  'image/png': ImageIcon,
  'image/gif': ImageIcon,
  'application/pdf': FileText,
  'text/plain': File,
  'application/msword': FileText,
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': FileText,
  'application/vnd.ms-excel': FileText,
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': FileText,
};

function formatFileSize(bytes: number) {
  if (!bytes) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${Math.round((bytes / Math.pow(k, i)) * 100) / 100} ${sizes[i]}`;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function AttachmentsPanel({ entityType, entityId }: Props) {
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleteTarget, setDeleteTarget] = useState<AttachmentResponse | null>(null);

  const { data: attachmentsData, isLoading, refetch } = useAttachments({
    related_to_type: entityType,
    related_to_id: entityId,
  });
  const presignedUpload = usePresignedUpload();
  const createAttachment = useCreateAttachment();
  const deleteAttachment = useDeleteAttachment();
  const { data: usersData } = useUsers({ skip: 0, limit: 200 });

  const attachments = attachmentsData?.data ?? [];
  const users = usersData?.data ?? [];

  const userNameById = useMemo(() => {
    const map = new Map<string, string>();
    users.forEach((u: any) => {
      const name = [u.first_name, u.last_name].filter(Boolean).join(' ').trim();
      map.set(u.id, name || u.email || u.id);
    });
    return map;
  }, [users]);

  const handleUpload = async (files: File[]) => {
    if (!files.length) return;
    setUploading(true);

    let successCount = 0;
    for (const file of files) {
      try {
        const contentType = file.type || 'application/octet-stream';
        const presigned = await presignedUpload.mutateAsync({
          filename: file.name,
          content_type: contentType,
        });

        const uploadRes = await fetch(presigned.upload_url, {
          method: 'PUT',
          headers: { 'Content-Type': contentType },
          body: file,
        });

        if (!uploadRes.ok) {
          throw new Error('Upload failed');
        }

        await createAttachment.mutateAsync({
          file_name: file.name,
          mime_type: file.type || 'application/octet-stream',
          storage_path: presigned.object_name,
          file_size: file.size,
          related_to_type: entityType,
          related_to_id: entityId,
        });

        successCount += 1;
      } catch (error: any) {
        toast.error(error.response?.data?.detail || error.response?.data?.message || error.message || 'Upload failed');
      }
    }

    setUploading(false);
    await refetch();

    if (successCount > 0) {
      toast.success(`${successCount} file${successCount === 1 ? '' : 's'} uploaded successfully`);
    }
  };

  const handleDownload = async (attachment: AttachmentResponse) => {
    try {
      const { download_url } = await attachmentsApi.getDownloadUrl(attachment.id);
      window.open(download_url, '_blank', 'noopener,noreferrer');
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.response?.data?.detail || 'Failed to generate download link');
    }
  };

  const handleBulkDownload = async () => {
    if (selectedIds.size === 0) return;
    try {
      const res = await attachmentsApi.bulkDownload(Array.from(selectedIds));
      downloadBlob(new Blob([res.data], { type: 'application/zip' }), 'attachments.zip');
      setSelectedIds(new Set());
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.response?.data?.detail || 'Failed to download attachments');
    }
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === attachments.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(attachments.map((a) => a.id)));
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    if (e.type === 'dragleave') setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    void handleUpload(Array.from(e.dataTransfer.files));
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    void handleUpload(files);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteAttachment.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(deleteTarget.id);
        return next;
      });
      await refetch();
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.response?.data?.detail || 'Failed to delete file');
    }
  };

  const getFileIcon = (mimeType: string) => FILE_ICONS[mimeType] || File;

  if (isLoading) {
    return (
      <div style={{ padding: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: '#6b7280' }}>
        <Loader2 size={18} className="animate-spin" /> Loading documents...
      </div>
    );
  }

  return (
    <div>
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        style={{
          border: `2px dashed ${dragActive ? '#2563eb' : '#d1d5db'}`,
          borderRadius: 8,
          padding: 32,
          textAlign: 'center',
          background: dragActive ? '#eff6ff' : '#f9fafb',
          cursor: 'pointer',
          marginBottom: 20,
          transition: 'all 0.2s',
          opacity: uploading ? 0.7 : 1,
        }}
        onClick={() => document.getElementById('attachments-upload')?.click()}
      >
        <input id="attachments-upload" type="file" multiple onChange={handleFileSelect} style={{ display: 'none' }} />
        <Upload size={32} color={dragActive ? '#2563eb' : '#6b7280'} style={{ marginBottom: 12 }} />
        <div style={{ fontWeight: 600, color: '#111827', marginBottom: 4 }}>{uploading ? 'Uploading...' : 'Drop files here or click to upload'}</div>
        <div style={{ fontSize: 13, color: '#6b7280' }}>Uploads are validated by the server for size and MIME type.</div>
      </div>

      {attachments.length > 0 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, padding: '0 4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="checkbox"
              checked={selectedIds.size === attachments.length && attachments.length > 0}
              onChange={toggleSelectAll}
              style={{ width: 16, height: 16, accentColor: '#2563eb' }}
            />
            <span style={{ fontSize: 13, color: '#6b7280' }}>
              {selectedIds.size > 0 ? `${selectedIds.size} selected` : `${attachments.length} files`}
            </span>
          </div>

          {selectedIds.size > 0 && (
            <button className="crm-btn crm-btn-primary" style={{ fontSize: 12, padding: '6px 12px' }} onClick={() => void handleBulkDownload()}>
              <Download size={14} /> Download Selected
            </button>
          )}
        </div>
      )}

      {attachments.length === 0 ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#6b7280' }}>
          <File size={48} style={{ marginBottom: 12, color: '#d1d5db' }} />
          <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>No documents yet</div>
          <div style={{ fontSize: 13 }}>Upload files to get started</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {attachments.map((attachment) => {
            const Icon = getFileIcon(attachment.mime_type || '');
            const isSelected = selectedIds.has(attachment.id);
            const uploadedBy = attachment.created_by ? userNameById.get(String(attachment.created_by)) : undefined;
            return (
              <div
                key={attachment.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: 12,
                  background: 'white',
                  borderRadius: 8,
                  border: '1px solid #e5e7eb',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#f9fafb')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'white')}
              >
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => toggleSelect(attachment.id)}
                  style={{ width: 16, height: 16, accentColor: '#2563eb' }}
                />

                <div style={{ flexShrink: 0 }}>
                  <div style={{ width: 48, height: 48, borderRadius: 6, background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={24} color="#6b7280" />
                  </div>
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 500, color: '#111827', fontSize: 14, marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {attachment.file_name}
                  </div>
                  <div style={{ display: 'flex', gap: 12, fontSize: 12, color: '#6b7280', flexWrap: 'wrap' }}>
                    <span>{formatFileSize(attachment.file_size || 0)}</span>
                    <span>{uploadedBy || (attachment.created_by ? String(attachment.created_by) : 'Unknown')}</span>
                    <span>{attachment.created_at ? new Date(attachment.created_at).toLocaleString() : '—'}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="crm-btn crm-btn-ghost" style={{ padding: '6px' }} onClick={() => void handleDownload(attachment)} title="Download">
                    <Download size={16} />
                  </button>
                  <button className="crm-btn crm-btn-ghost" style={{ padding: '6px', color: '#dc2626' }} onClick={() => setDeleteTarget(attachment)} title="Delete">
                    <X size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
        title="Delete file"
        description={deleteTarget ? `Delete "${deleteTarget.file_name}"? This action cannot be undone.` : ''}
        confirmText="Delete"
        variant="error"
        isLoading={deleteAttachment.isPending}
      />
    </div>
  );
}

