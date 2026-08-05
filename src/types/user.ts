export interface UserResponse {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  is_active: boolean;
  is_online: boolean;
  profile_picture_url: string | null;
  email_signature: string | null;
  role_id: string;
  role_name?: string | null;
  tenant_id: string;
  version: number;
  two_factor_enabled: boolean;
  last_active_at: string | null;
  permissions?: string[];
}

export interface UserCreate {
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  role_id: string;
}

export interface UserUpdate {
  first_name?: string;
  last_name?: string;
  phone?: string;
  role_id?: string;
  profile_picture_url?: string;
  email_signature?: string;
}

export interface InvitationResponse {
  id: string;
  email: string;
  role_id: string;
  token: string;
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
  expires_at: string;
  invited_by: string;
  tenant_id: string;
  version: number;
}
