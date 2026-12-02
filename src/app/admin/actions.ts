"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient, createServiceRoleClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import type { ActionResult, Role } from "@/lib/types";

async function adminContext() {
  const profile = await requireRole(["admin"], "/login/admin");
  const supabase = await createServerSupabaseClient();
  return { supabase, profile };
}

async function logAudit(
  actorId: string,
  action: string,
  details: Record<string, unknown>,
  targetTable?: string,
  targetId?: string
) {
  const supabase = await createServerSupabaseClient();
  await supabase.from("audit_logs").insert({
    actor_id: actorId,
    action,
    target_table: targetTable ?? null,
    target_id: targetId ?? null,
    details,
  });
}

export async function createUser(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const { profile: admin } = await adminContext();

  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const role = String(formData.get("role") ?? "") as Role;
  const shopId = String(formData.get("shopId") ?? "") || null;
  const newShopName = String(formData.get("newShopName") ?? "").trim();

  if (!fullName || !email || !password || !role) {
    return { ok: false, message: "Fill in every required field." };
  }
  if (password.length < 8) {
    return { ok: false, message: "Password must be at least 8 characters." };
  }
  if (role === "cashier" && !shopId) {
    return { ok: false, message: "Choose which shop this cashier belongs to." };
  }
  if (role === "owner" && !shopId && !newShopName) {
    return { ok: false, message: "Enter a new shop name, or choose an existing shop to attach this owner to." };
  }

  let serviceClient;
  try {
    serviceClient = createServiceRoleClient();
  } catch {
    return {
      ok: false,
      message: "SUPABASE_SERVICE_ROLE_KEY is not configured on the server. Add it to .env.local.",
    };
  }

  const { data: created, error: createError } = await serviceClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  if (createError || !created.user) {
    return { ok: false, message: createError?.message ?? "Could not create the account." };
  }

  const supabase = await createServerSupabaseClient();

  let finalShopId = shopId;
  if (role === "owner" && !shopId && newShopName) {
    const { data: shop, error: shopError } = await supabase
      .from("shops")
      .insert({ name: newShopName, owner_id: created.user.id })
      .select()
      .single();
    if (shopError || !shop) {
      return { ok: false, message: "User created, but the shop could not be set up." };
    }
    finalShopId = shop.id;
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      full_name: fullName,
      role,
      shop_id: role === "admin" ? null : finalShopId,
    })
    .eq("id", created.user.id);

  if (profileError) {
    return { ok: false, message: profileError.message };
  }

  await logAudit(admin.id, "user_created", { email, role }, "profiles", created.user.id);

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  return { ok: true, message: `${fullName} added as ${role}.` };
}

export async function changeUserRole(formData: FormData): Promise<void> {
  const { supabase, profile: admin } = await adminContext();
  const userId = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "") as Role;
  if (!userId || !role) return;

  await supabase.from("profiles").update({ role, shop_id: role === "admin" ? null : undefined }).eq("id", userId);
  await logAudit(admin.id, "user_role_changed", { role }, "profiles", userId);

  revalidatePath("/admin/users");
}

export async function toggleUserActive(formData: FormData): Promise<void> {
  const { supabase, profile: admin } = await adminContext();
  const userId = String(formData.get("userId") ?? "");
  const nextActive = formData.get("nextActive") === "true";
  if (!userId) return;

  await supabase.from("profiles").update({ is_active: nextActive }).eq("id", userId);
  await logAudit(admin.id, "user_status_changed", { is_active: nextActive }, "profiles", userId);

  revalidatePath("/admin/users");
}

/**
 * Logs a manual backup checkpoint. Executing an actual pg_dump / storage
 * snapshot requires the Supabase Management API with an organization-level
 * token, which should be called from a trusted server job (e.g. a Supabase
 * Edge Function on a schedule) rather than this web app. This action gives
 * admins a visible, audited record of when a backup was requested, and is
 * the hook point to wire that job in.
 */
export async function triggerBackupCheckpoint(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const { profile: admin } = await adminContext();
  const note = String(formData.get("note") ?? "").trim();

  await logAudit(admin.id, "backup_checkpoint", { note, requested_at: new Date().toISOString() });

  revalidatePath("/admin/backups");
  return { ok: true, message: "Backup checkpoint logged." };
}
