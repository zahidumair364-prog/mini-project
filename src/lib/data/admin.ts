import "server-only";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { todayISO, isLowStock } from "@/lib/utils";
import type { Profile, Shop, AuditLog } from "@/lib/types";

export interface ShopWithStats extends Shop {
  productCount: number;
  lowStockCount: number;
  todayRevenue: number;
  userCount: number;
}

export async function getAllShopsWithStats(): Promise<ShopWithStats[]> {
  const supabase = await createServerSupabaseClient();

  const { data: shops } = await supabase.from("shops").select("*").order("created_at", { ascending: false });
  if (!shops || shops.length === 0) return [];

  const shopIds = shops.map((s) => s.id);

  const [{ data: products }, { data: profiles }, { data: todaySales }] = await Promise.all([
    supabase.from("products").select("id, shop_id, quantity, low_stock_threshold").in("shop_id", shopIds),
    supabase.from("profiles").select("id, shop_id").in("shop_id", shopIds),
    supabase
      .from("sales")
      .select("shop_id, total_amount")
      .in("shop_id", shopIds)
      .gte("sold_at", `${todayISO()}T00:00:00.000Z`),
  ]);

  return shops.map((shop) => {
    const shopProducts = (products ?? []).filter((p) => p.shop_id === shop.id);
    const lowStockCount = shopProducts.filter((p) => isLowStock(p.quantity, p.low_stock_threshold)).length;
    const userCount = (profiles ?? []).filter((p) => p.shop_id === shop.id).length;
    const todayRevenue = (todaySales ?? [])
      .filter((s) => s.shop_id === shop.id)
      .reduce((sum, s) => sum + Number(s.total_amount), 0);

    return {
      ...shop,
      productCount: shopProducts.length,
      lowStockCount,
      todayRevenue,
      userCount,
    };
  });
}

export interface GlobalAnalytics {
  totalShops: number;
  totalUsers: number;
  totalProducts: number;
  totalLowStock: number;
  todayRevenueAllShops: number;
}

export async function getGlobalAnalytics(): Promise<GlobalAnalytics> {
  const supabase = await createServerSupabaseClient();

  const [{ count: totalShops }, { count: totalUsers }, { data: products }, { data: todaySales }] =
    await Promise.all([
      supabase.from("shops").select("id", { count: "exact", head: true }),
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("products").select("id, quantity, low_stock_threshold"),
      supabase
        .from("sales")
        .select("total_amount")
        .gte("sold_at", `${todayISO()}T00:00:00.000Z`),
    ]);

  const totalLowStock = (products ?? []).filter((p) => isLowStock(p.quantity, p.low_stock_threshold)).length;
  const todayRevenueAllShops = (todaySales ?? []).reduce((sum, s) => sum + Number(s.total_amount), 0);

  return {
    totalShops: totalShops ?? 0,
    totalUsers: totalUsers ?? 0,
    totalProducts: products?.length ?? 0,
    totalLowStock,
    todayRevenueAllShops,
  };
}

export interface UserWithShop extends Profile {
  shop_name: string | null;
  email: string | null;
}

export async function getAllUsers(): Promise<UserWithShop[]> {
  const supabase = await createServerSupabaseClient();

  const { data: profiles } = await supabase
    .from("profiles")
    .select("*, shop:shops(name)")
    .order("created_at", { ascending: false });

  return (
    (profiles as (Profile & { shop: { name: string } | null })[] | null)?.map((p) => ({
      ...p,
      shop_name: p.shop?.name ?? null,
      email: null, // auth.users email isn't readable via the anon/server client; see admin actions for service-role lookups
    })) ?? []
  );
}

export async function getAllShopsForSelect(): Promise<Pick<Shop, "id" | "name">[]> {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase.from("shops").select("id, name").order("name");
  return data ?? [];
}

export interface StockMovementAuditRow {
  id: string;
  movement_type: "restock" | "sale" | "adjustment";
  quantity_change: number;
  note: string;
  created_at: string;
  product: { name: string } | null;
  shop: { name: string } | null;
}

export async function getInventoryAuditTrail(limit = 100): Promise<StockMovementAuditRow[]> {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("stock_movements")
    .select("id, movement_type, quantity_change, note, created_at, product:products(name), shop:shops(name)")
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data as unknown as StockMovementAuditRow[]) ?? [];
}

export async function getBackupAuditLogs(limit = 20): Promise<AuditLog[]> {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("audit_logs")
    .select("*")
    .eq("action", "backup_checkpoint")
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data as AuditLog[]) ?? [];
}

export async function getUserAuditLogs(limit = 30): Promise<AuditLog[]> {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("audit_logs")
    .select("*")
    .in("action", ["user_created", "user_role_changed", "user_status_changed"])
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data as AuditLog[]) ?? [];
}
