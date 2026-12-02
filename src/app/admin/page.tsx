import { Store, Users, PackageX, IndianRupee } from "lucide-react";
import { getAllShopsWithStats, getGlobalAnalytics } from "@/lib/data/admin";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";

export default async function AdminOverviewPage() {
  const [analytics, shops] = await Promise.all([getGlobalAnalytics(), getAllShopsWithStats()]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Shops on the platform" value={String(analytics.totalShops)} icon={Store} />
        <StatCard label="User accounts" value={String(analytics.totalUsers)} icon={Users} />
        <StatCard
          label="Revenue today, all shops"
          value={formatCurrency(analytics.todayRevenueAllShops)}
          icon={IndianRupee}
        />
        <StatCard
          label="Low-stock items, all shops"
          value={String(analytics.totalLowStock)}
          icon={PackageX}
          tone={analytics.totalLowStock > 0 ? "danger" : "default"}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Shops</CardTitle>
          <CardDescription>Every registered shop and its current standing.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {shops.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">
              No shops have registered yet.
            </p>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Shop</TH>
                  <TH>Users</TH>
                  <TH>Products</TH>
                  <TH>Low stock</TH>
                  <TH>Revenue today</TH>
                  <TH>Registered</TH>
                </TR>
              </THead>
              <TBody>
                {shops.map((shop) => (
                  <TR key={shop.id}>
                    <TD className="font-medium text-slate-900">{shop.name}</TD>
                    <TD>{shop.userCount}</TD>
                    <TD>{shop.productCount}</TD>
                    <TD>
                      {shop.lowStockCount > 0 ? (
                        <Badge tone="warning">{shop.lowStockCount}</Badge>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </TD>
                    <TD>{formatCurrency(shop.todayRevenue)}</TD>
                    <TD className="text-slate-400">{formatDate(shop.created_at)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
