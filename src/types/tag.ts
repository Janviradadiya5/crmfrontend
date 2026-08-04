export interface TagResponse {
  id: string;
  name: string;
  color: string | null;
  description: string | null;
  tenant_id: string;
  version: number;
}

export interface TagCreate {
  name: string;
  color?: string;
  description?: string;
}
