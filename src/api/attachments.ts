import api from './client';
import type { AttachmentResponse, PresignedUploadResponse } from '@/types/attachment';
import type { ApiListResponse, ApiResponse } from '@/types/api';

export const attachmentsApi = {
  list: (params: { related_to_type: string; related_to_id: string }) =>
    api.get<ApiListResponse<AttachmentResponse>>('/attachments/', { params })
      .then((r) => r.data),

  getPresignedUpload: (filename: string, contentType: string) =>
    api.post<ApiResponse<PresignedUploadResponse>>('/attachments/presigned-upload', null, {
      params: { filename, content_type: contentType },
    }).then((r) => r.data.data),

  create: (data: {
    file_name: string;
    mime_type: string;
    storage_path: string;
    file_size: number;
    related_to_type: string;
    related_to_id: string;
  }) =>
    api.post<ApiResponse<AttachmentResponse>>('/attachments/', data)
      .then((r) => r.data.data),

  getDownloadUrl: (id: string) =>
    api.get<ApiResponse<{ download_url: string }>>(`/attachments/${id}/download`)
      .then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/attachments/${id}`),

  bulkDownload: (ids: string[]) =>
    api.get('/attachments/bulk-download', {
      params: { ids: ids.join(',') },
      responseType: 'blob',
    }),
};
