import "server-only";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Profile, Role } from "@/lib/types";

/**
 * Fetches the signed-in user's profile (role + shop), or null if no one
 * is signed in. Use in Server Components / Server Actions only.
 */
export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return (profile as Profile) ?? null;
}

/**
 * Loads the current profile and redirects to the right login page if
 * either no one is signed in, or the signed-in account doesn't hold one
 * of `allowedRoles`. Call this at the top of a protected layout.
 */
export async function requireRole(allowedRoles: Role[], loginPath: string): Promise<Profile> {
  const profile = await getCurrentProfile();

  if (!profile || !allowedRoles.includes(profile.role)) {
    redirect(loginPath);
  }

  if (!profile.is_active) {
    redirect(`${loginPath}?error=account-disabled`);
  }

  return profile;
}
