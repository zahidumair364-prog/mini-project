// Shared domain types, mirroring supabase/schema.sql.
// Keeping these hand-written (rather than generated) keeps the app
// readable; swap in `supabase gen types typescript` output later if desired.

export type Role = "admin" | "owner" | "cashier";

export interface Profile {
  id: string;
  full_name: string;
  role: Role;
  shop_id: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Shop {
  id: string;
  name: string;
  owner_id: string;
  created_at: string;
}

export interface Product {
  id: string;
  shop_id: string;
  name: string;
  sku: string | null;
  purchase_price: number;
  selling_price: number;
  quantity: number;
  low_stock_threshold: number;
  created_at: string;
  updated_at: string;
}

export interface Sale {
  id: string;
  shop_id: string;
  product_id: string;
  quantity: number;
  sale_price: number;
  total_amount: number;
  sold_at: string;
  created_by: string;
}

export type StockMovementType = "restock" | "sale" | "adjustment";

export interface StockMovement {
  id: string;
  shop_id: string;
  product_id: string;
  movement_type: StockMovementType;
  quantity_change: number;
  note: string;
  created_at: string;
  created_by: string;
}

export type LedgerEntryType = "cash_in" | "expense";

export interface LedgerEntry {
  id: string;
  shop_id: string;
  entry_type: LedgerEntryType;
  amount: number;
  description: string;
  entry_date: string;
  created_at: string;
  created_by: string;
}

export type KhataEntryType = "credit_given" | "payment_received";

export interface KhataEntry {
  id: string;
  shop_id: string;
  customer_name: string;
  phone: string;
  amount: number;
  entry_type: KhataEntryType;
  note: string;
  entry_date: string;
  created_at: string;
  created_by: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  target_table: string | null;
  target_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export interface ActionResult<T = undefined> {
  ok: boolean;
  message?: string;
  data?: T;
}
