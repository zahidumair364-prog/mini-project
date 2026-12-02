import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

/**
 * Route protection, enforced before any page renders:
 *  - /dashboard/*  requires a signed-in user.
 *  - /admin/*      requires a signed-in user (role is checked again in
 *                   src/app/admin/layout.tsx, which can reach the database —
 *                   middleware only confirms a session exists).
 *  - already signed in + visiting a /login/* page -> bounce to the right
 *    home page instead of showing the form again.
 *
 * Fine-grained role checks (admin vs owner vs cashier) happen in the
 * dashboard/admin layouts because they need a `profiles` row lookup, which
 * is simpler to do with the full Supabase server client there than in the
 * edge middleware runtime.
 */
export async function middleware(request: NextRequest) {
  const { response, user } = await updateSession(request);
  const { pathname } = request.nextUrl;

  const isDashboardRoute = pathname.startsWith("/dashboard");
  const isAdminRoute = pathname.startsWith("/admin");
  const isLoginRoute = pathname.startsWith("/login");

  if (!user && isDashboardRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login/shop";
    url.searchParams.set("redirectedFrom", pathname);
    return NextResponse.redirect(url);
  }

  if (!user && isAdminRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login/admin";
    url.searchParams.set("redirectedFrom", pathname);
    return NextResponse.redirect(url);
  }

  if (user && isLoginRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Run on every route except static assets and Next.js internals, so
     * the session cookie stays fresh app-wide.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
