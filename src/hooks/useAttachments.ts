import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { attachmentsApi } from '@/api/attachments';
import type { PresignedUploadResponse, AttachmentResponse } from '@/types/attachment';
import { toast } from 'sonner';

export function useAttachments(params: { related_to_type: string; related_to_id: string }) {
  return useQuery({
    queryKey: ['attachments', params],
    queryFn: () => attachmentsApi.list(params),
    enabled: !!params.related_to_type && !!params.related_to_id,
  });
}

export function useCreateAttachment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      file_name: string;
      mime_type: string;
      storage_path: string;
      file_size: number;
      related_to_type: string;
      related_to_id: string;
    }) => attachmentsApi.create(data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['attachments', { related_to_type: variables.related_to_type, related_to_id: variables.related_to_id }] });
      toast.success('File uploaded successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to upload file');
    },
  });
}

export function useDeleteAttachment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => attachmentsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['attachments'] });
      toast.success('File deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete file');
    },
  });
}

export function usePresignedUpload() {
  return useMutation({
    mutationFn: ({
      filename,
      content_type,
      contentType,
    }: {
      filename: string;
      content_type?: string;
      contentType?: string;
    }) => attachmentsApi.getPresignedUpload(filename, content_type ?? contentType ?? 'application/octet-stream'),
    onError: (error: any) => {
      toast.error(error.response?.data?.message || error.response?.data?.detail || 'Failed to get upload URL');
    },
  });
}
