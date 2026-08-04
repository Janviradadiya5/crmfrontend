export interface ProductResponse {
  id: string;
  name: string;
  type: 'Product' | 'Service';
  category: string | null;
  sku: string | null;
  description: string | null;
  unit_price: number;
  tax_rate: number;
  is_active: boolean;
  tenant_id: string;
  version: number;
}

export interface ProductCreate {
  name: string;
  type?: 'Product' | 'Service';
  category?: string;
  sku?: string;
  description?: string;
  unit_price?: number;
  tax_rate?: number;
  is_active?: boolean;
}

export type ProductUpdate = Partial<ProductCreate>;
