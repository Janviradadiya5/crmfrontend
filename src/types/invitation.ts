export interface InvitationResponse {
  id: string;
  email: string;
  role_id: string;
  role_name: string;
  invited_by: string;
  invited_by_name: string;
  created_at: string;
  expires_at: string;
  accepted_at: string | null;
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
}

export interface InvitationCreate {
  email: string;
  role_id: string;
}
