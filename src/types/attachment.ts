export interface AttachmentResponse {
  id: string;
  tenant_id: string;
  file_name: string;
  file_size: number | null;
  mime_type: string | null;
  storage_path: string;
  related_to_type: string;
  related_to_id: string;
  created_by: string | null;
  created_at: string;
}

export interface PresignedUploadResponse {
  upload_url: string;
  object_name: string;
}

export interface AttachmentCreate {
  file_name: string;
  file_size?: number;
  mime_type?: string;
  storage_path: string;
  related_to_type: string;
  related_to_id: string;
}
