import "server-only";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { todayISO, isLowStock } from "@/lib/utils";
import type { Product, Sale, LedgerEntry, KhataEntry, StockMovement } from "@/lib/types";

export async function getProducts(shopId: string): Promise<Product[]> {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("products")
    .select("*")
    .eq("shop_id", shopId)
    .order("name", { ascending: true });
  return (data as Product[]) ?? [];
}

export async function getLowStockProducts(shopId: string): Promise<Product[]> {
  const products = await getProducts(shopId);
  return products.filter((p) => isLowStock(p.quantity, p.low_stock_threshold));
}

export async function getRecentSales(shopId: string, limit = 20) {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("sales")
    .select("*, product:products(name)")
    .eq("shop_id", shopId)
    .order("sold_at", { ascending: false })
    .limit(limit);
  return (data as (Sale & { product: { name: string } | null })[]) ?? [];
}

export async function getTodaySales(shopId: string) {
  const supabase = await createServerSupabaseClient();
  const start = `${todayISO()}T00:00:00.000Z`;
  const { data } = await supabase
    .from("sales")
    .select("*, product:products(name, purchase_price)")
    .eq("shop_id", shopId)
    .gte("sold_at", start)
    .order("sold_at", { ascending: false });
  return (data as (Sale & { product: { name: string; purchase_price: number } | null })[]) ?? [];
}

export async function getLedgerEntries(shopId: string, limit = 50): Promise<LedgerEntry[]> {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("ledger_entries")
    .select("*")
    .eq("shop_id", shopId)
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data as LedgerEntry[]) ?? [];
}

export async function getTodayLedgerEntries(shopId: string): Promise<LedgerEntry[]> {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("ledger_entries")
    .select("*")
    .eq("shop_id", shopId)
    .eq("entry_date", todayISO())
    .order("created_at", { ascending: false });
  return (data as LedgerEntry[]) ?? [];
}

export async function getKhataEntries(shopId: string, limit = 50): Promise<KhataEntry[]> {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("khata_entries")
    .select("*")
    .eq("shop_id", shopId)
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data as KhataEntry[]) ?? [];
}

/** Net amount each customer currently owes (credit given minus payments received). */
export async function getKhataBalances(shopId: string) {
  const entries = await getKhataEntries(shopId, 500);
  const balances = new Map<string, { customer_name: string; phone: string; balance: number }>();

  for (const entry of entries) {
    const key = entry.customer_name.trim().toLowerCase();
    const existing = balances.get(key) ?? {
      customer_name: entry.customer_name,
      phone: entry.phone,
      balance: 0,
    };
    existing.balance += entry.entry_type === "credit_given" ? entry.amount : -entry.amount;
    balances.set(key, existing);
  }

  return Array.from(balances.values())
    .filter((b) => Math.round(b.balance * 100) !== 0)
    .sort((a, b) => b.balance - a.balance);
}

export async function getRecentStockMovements(shopId: string, limit = 20) {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("stock_movements")
    .select("*, product:products(name)")
    .eq("shop_id", shopId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data as (StockMovement & { product: { name: string } | null })[]) ?? [];
}

export interface DailySummary {
  date: string;
  revenue: number;
  costOfGoodsSold: number;
  estimatedProfit: number;
  cashIn: number;
  expenses: number;
  netCash: number;
  unitsSold: number;
  lowStockCount: number;
}

export async function getDailySummary(shopId: string): Promise<DailySummary> {
  const [sales, ledger, lowStock] = await Promise.all([
    getTodaySales(shopId),
    getTodayLedgerEntries(shopId),
    getLowStockProducts(shopId),
  ]);

  const revenue = sales.reduce((sum, s) => sum + Number(s.total_amount), 0);
  const costOfGoodsSold = sales.reduce(
    (sum, s) => sum + Number(s.product?.purchase_price ?? 0) * s.quantity,
    0
  );
  const unitsSold = sales.reduce((sum, s) => sum + s.quantity, 0);

  const cashIn = ledger
    .filter((e) => e.entry_type === "cash_in")
    .reduce((sum, e) => sum + Number(e.amount), 0);
  const expenses = ledger
    .filter((e) => e.entry_type === "expense")
    .reduce((sum, e) => sum + Number(e.amount), 0);

  return {
    date: todayISO(),
    revenue,
    costOfGoodsSold,
    estimatedProfit: revenue - costOfGoodsSold,
    cashIn,
    expenses,
    netCash: revenue + cashIn - expenses,
    unitsSold,
    lowStockCount: lowStock.length,
  };
}
