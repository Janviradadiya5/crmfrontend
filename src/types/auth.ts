export interface LoginRequest {
  username: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  token_type: string;
}

export interface TwoFactorRequired {
  requires_2fa: true;
  temp_token: string;
  user_id: string;
}

export interface TwoFactorVerifyRequest {
  temp_token: string;
  totp_code: string;
}

export interface TwoFactorSetupResponse {
  totp_secret: string;
  provisioning_uri: string;
}

export interface RegisterRequest {
  name: string;
  admin_email: string;
  admin_password: string;
  admin_first_name: string;
  admin_last_name: string;
}
