import { LayoutDashboard, Users, History, DatabaseBackup } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { Sidebar, type NavItem } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { ROLE_LABELS } from "@/lib/constants";

const navItems: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/users", label: "User accounts", icon: Users },
  { href: "/admin/audit", label: "Inventory audit", icon: History },
  { href: "/admin/backups", label: "Backups", icon: DatabaseBackup },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole(["admin"], "/login/admin");

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar items={navItems} brand="System administration" accent="slate" />
      <div className="flex min-h-screen flex-1 flex-col pb-14 md:pb-0">
        <Topbar
          title="Administration"
          subtitle="Global system view across every shop"
          userName={profile.full_name || "Administrator"}
          userRole={ROLE_LABELS[profile.role]}
        />
        <main className="flex-1 p-6">{children}</main>
      </div>
      <MobileNav items={navItems} />
    </div>
  );
}
