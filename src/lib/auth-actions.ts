"use server";

import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

/**
 * Signs in a shop owner or cashier. Rejects admin accounts so the two
 * login surfaces stay genuinely separate, not just cosmetically.
 */
export async function signInShop(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { ok: false, message: "Enter your email and password." };
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !data.user) {
    return { ok: false, message: "Incorrect email or password." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", data.user.id)
    .single();

  if (!profile || profile.role === "admin") {
    await supabase.auth.signOut();
    return { ok: false, message: "This sign-in is for shop accounts only." };
  }

  if (!profile.is_active) {
    await supabase.auth.signOut();
    return { ok: false, message: "This account has been disabled. Contact your admin." };
  }

  redirect("/dashboard");
}

/**
 * Signs in a system administrator. Rejects owner/cashier accounts.
 */
export async function signInAdmin(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { ok: false, message: "Enter your email and password." };
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !data.user) {
    return { ok: false, message: "Incorrect email or password." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", data.user.id)
    .single();

  if (!profile || profile.role !== "admin") {
    await supabase.auth.signOut();
    return { ok: false, message: "This account does not have administrator access." };
  }

  if (!profile.is_active) {
    await supabase.auth.signOut();
    return { ok: false, message: "This account has been disabled." };
  }

  redirect("/admin");
}

/**
 * Self-service sign-up for a new shop owner: creates the auth user, a shop
 * record, and links the auto-created profile row to it.
 */
export async function registerShop(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const shopName = String(formData.get("shopName") ?? "").trim();
  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!shopName || !fullName || !email || !password) {
    return { ok: false, message: "Fill in every field." };
  }
  if (password.length < 8) {
    return { ok: false, message: "Use a password of at least 8 characters." };
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });

  if (error) {
    return { ok: false, message: error.message };
  }
  if (!data.user) {
    return { ok: false, message: "Could not create the account. Try again." };
  }

  // If email confirmation is required, there is no session yet — the
  // trigger has still created the profile row, so finish shop setup now
  // and let the owner sign in once they confirm their address.
  const { data: shop, error: shopError } = await supabase
    .from("shops")
    .insert({ name: shopName, owner_id: data.user.id })
    .select()
    .single();

  if (shopError || !shop) {
    return { ok: false, message: "Account created, but the shop could not be set up. Contact support." };
  }

  await supabase
    .from("profiles")
    .update({ full_name: fullName, role: "owner", shop_id: shop.id })
    .eq("id", data.user.id);

  if (!data.session) {
    return {
      ok: true,
      message: "Account created. Check your email to confirm it, then sign in.",
    };
  }

  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut();
  redirect("/");
}
