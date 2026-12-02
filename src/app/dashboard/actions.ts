"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { MAX_PRODUCTS_PER_SHOP } from "@/lib/constants";
import type { ActionResult } from "@/lib/types";

async function shopContext() {
  const profile = await requireRole(["owner", "cashier"], "/login/shop");
  if (!profile.shop_id) {
    throw new Error("Your account is not linked to a shop yet.");
  }
  const supabase = await createServerSupabaseClient();
  return { supabase, shopId: profile.shop_id, profile };
}

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

export async function addProduct(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const { supabase, shopId } = await shopContext();

  const { count } = await supabase
    .from("products")
    .select("id", { count: "exact", head: true })
    .eq("shop_id", shopId);

  if ((count ?? 0) >= MAX_PRODUCTS_PER_SHOP) {
    return { ok: false, message: `You've reached the ${MAX_PRODUCTS_PER_SHOP}-product limit for one shop.` };
  }

  const name = String(formData.get("name") ?? "").trim();
  const sku = String(formData.get("sku") ?? "").trim();
  const purchasePrice = Number(formData.get("purchasePrice"));
  const sellingPrice = Number(formData.get("sellingPrice"));
  const quantity = Number(formData.get("quantity"));
  const lowStockThreshold = Number(formData.get("lowStockThreshold") || 5);

  if (!name || Number.isNaN(purchasePrice) || Number.isNaN(sellingPrice) || Number.isNaN(quantity)) {
    return { ok: false, message: "Fill in the product name, prices, and starting quantity." };
  }

  const { error } = await supabase.from("products").insert({
    shop_id: shopId,
    name,
    sku: sku || null,
    purchase_price: purchasePrice,
    selling_price: sellingPrice,
    quantity,
    low_stock_threshold: lowStockThreshold,
  });

  if (error) return { ok: false, message: error.message };

  revalidatePath("/dashboard/inventory");
  revalidatePath("/dashboard");
  return { ok: true, message: `${name} added to inventory.` };
}

export async function updateProduct(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const { supabase, shopId } = await shopContext();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const sku = String(formData.get("sku") ?? "").trim();
  const purchasePrice = Number(formData.get("purchasePrice"));
  const sellingPrice = Number(formData.get("sellingPrice"));
  const lowStockThreshold = Number(formData.get("lowStockThreshold") || 5);

  if (!id || !name) return { ok: false, message: "Missing product details." };

  const { error } = await supabase
    .from("products")
    .update({
      name,
      sku: sku || null,
      purchase_price: purchasePrice,
      selling_price: sellingPrice,
      low_stock_threshold: lowStockThreshold,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("shop_id", shopId);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/dashboard/inventory");
  return { ok: true, message: "Product updated." };
}

export async function deleteProduct(formData: FormData): Promise<void> {
  const { supabase, shopId, profile } = await shopContext();
  if (profile.role !== "owner") return; // only the owner can delete

  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await supabase.from("products").delete().eq("id", id).eq("shop_id", shopId);
  revalidatePath("/dashboard/inventory");
  revalidatePath("/dashboard");
}

// ---------------------------------------------------------------------------
// Sales (uses the record_sale RPC so the stock deduction is atomic)
// ---------------------------------------------------------------------------

export async function recordSale(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const { supabase } = await shopContext();

  const productId = String(formData.get("productId") ?? "");
  const quantity = Number(formData.get("quantity"));
  const salePrice = Number(formData.get("salePrice"));

  if (!productId || !quantity || quantity <= 0 || Number.isNaN(salePrice)) {
    return { ok: false, message: "Choose a product and enter a valid quantity and price." };
  }

  const { error } = await supabase.rpc("record_sale", {
    p_product_id: productId,
    p_quantity: quantity,
    p_sale_price: salePrice,
  });

  if (error) return { ok: false, message: error.message };

  revalidatePath("/dashboard/sales");
  revalidatePath("/dashboard/inventory");
  revalidatePath("/dashboard/summary");
  revalidatePath("/dashboard");
  return { ok: true, message: "Sale recorded and stock updated." };
}

export async function restockProduct(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const { supabase } = await shopContext();

  const productId = String(formData.get("productId") ?? "");
  const quantity = Number(formData.get("quantity"));
  const note = String(formData.get("note") ?? "Restock");

  if (!productId || !quantity || quantity <= 0) {
    return { ok: false, message: "Choose a product and a positive quantity." };
  }

  const { error } = await supabase.rpc("restock_product", {
    p_product_id: productId,
    p_quantity: quantity,
    p_note: note,
  });

  if (error) return { ok: false, message: error.message };

  revalidatePath("/dashboard/inventory");
  revalidatePath("/dashboard");
  return { ok: true, message: "Stock received and inventory updated." };
}

// ---------------------------------------------------------------------------
// Financial ledger
// ---------------------------------------------------------------------------

export async function addLedgerEntry(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const { supabase, shopId } = await shopContext();

  const entryType = String(formData.get("entryType") ?? "");
  const amount = Number(formData.get("amount"));
  const description = String(formData.get("description") ?? "").trim();
  const entryDate = String(formData.get("entryDate") ?? "") || undefined;

  if ((entryType !== "cash_in" && entryType !== "expense") || !amount || amount <= 0) {
    return { ok: false, message: "Choose a type and enter an amount greater than zero." };
  }

  const { error } = await supabase.from("ledger_entries").insert({
    shop_id: shopId,
    entry_type: entryType,
    amount,
    description,
    ...(entryDate ? { entry_date: entryDate } : {}),
  });

  if (error) return { ok: false, message: error.message };

  revalidatePath("/dashboard/ledger");
  revalidatePath("/dashboard/summary");
  revalidatePath("/dashboard");
  return { ok: true, message: "Ledger entry added." };
}

// ---------------------------------------------------------------------------
// Khata (customer credit book)
// ---------------------------------------------------------------------------

export async function addKhataEntry(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const { supabase, shopId } = await shopContext();

  const customerName = String(formData.get("customerName") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const amount = Number(formData.get("amount"));
  const entryType = String(formData.get("entryType") ?? "");
  const note = String(formData.get("note") ?? "").trim();

  if (!customerName || !amount || amount <= 0) {
    return { ok: false, message: "Enter a customer name and an amount greater than zero." };
  }
  if (entryType !== "credit_given" && entryType !== "payment_received") {
    return { ok: false, message: "Choose whether this is credit given or a payment received." };
  }

  const { error } = await supabase.from("khata_entries").insert({
    shop_id: shopId,
    customer_name: customerName,
    phone,
    amount,
    entry_type: entryType,
    note,
  });

  if (error) return { ok: false, message: error.message };

  revalidatePath("/dashboard/ledger");
  return { ok: true, message: "Khata entry saved." };
}
