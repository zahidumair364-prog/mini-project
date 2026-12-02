import { LayoutDashboard, Package, ShoppingCart, Wallet, FileBarChart } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { Sidebar, type NavItem } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ROLE_LABELS } from "@/lib/constants";

const navItems: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/inventory", label: "Inventory", icon: Package },
  { href: "/dashboard/sales", label: "Sales", icon: ShoppingCart },
  { href: "/dashboard/ledger", label: "Ledger & Khata", icon: Wallet },
  { href: "/dashboard/summary", label: "Daily summary", icon: FileBarChart },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole(["owner", "cashier"], "/login/shop");

  const supabase = await createServerSupabaseClient();
  const { data: shop } = profile.shop_id
    ? await supabase.from("shops").select("name").eq("id", profile.shop_id).single()
    : { data: null };

  return (
    <div className="flex min-h-screen">
      <Sidebar items={navItems} brand={shop?.name ?? "Your shop"} accent="emerald" />
      <div className="flex min-h-screen flex-1 flex-col pb-14 md:pb-0">
        <Topbar
          title={shop?.name ?? "Your shop"}
          subtitle="Shop dashboard"
          userName={profile.full_name || "Shop user"}
          userRole={ROLE_LABELS[profile.role]}
        />
        <main className="flex-1 bg-slate-50 p-6">{children}</main>
      </div>
      <MobileNav items={navItems} />
    </div>
  );
}
