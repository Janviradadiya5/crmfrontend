export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string | null;
}

export interface ApiListResponse<T> {
  success: boolean;
  data: T[];
  message: string | null;
  meta: PaginationMeta;
}

export interface PaginationMeta {
  total: number;
  skip: number;
  limit: number;
}

export interface PaginationParams {
  skip?: number;
  limit?: number;
  search?: string;
}
