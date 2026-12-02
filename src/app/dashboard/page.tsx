import Link from "next/link";
import { IndianRupee, TrendingUp, PackageX, Wallet } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getDailySummary, getLowStockProducts, getRecentSales } from "@/lib/data/dashboard";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { formatCurrency, formatDateTime } from "@/lib/utils";

export default async function DashboardOverviewPage() {
  const profile = await requireRole(["owner", "cashier"], "/login/shop");
  const shopId = profile.shop_id!;

  const [summary, lowStock, recentSales] = await Promise.all([
    getDailySummary(shopId),
    getLowStockProducts(shopId),
    getRecentSales(shopId, 8),
  ]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Today's revenue"
          value={formatCurrency(summary.revenue)}
          icon={IndianRupee}
          helpText={`${summary.unitsSold} units sold`}
        />
        <StatCard
          label="Estimated profit"
          value={formatCurrency(summary.estimatedProfit)}
          icon={TrendingUp}
          helpText="Revenue minus cost of goods sold"
        />
        <StatCard
          label="Cash in hand (net, today)"
          value={formatCurrency(summary.netCash)}
          icon={Wallet}
          helpText="Sales + cash in − expenses"
        />
        <StatCard
          label="Low-stock items"
          value={String(summary.lowStockCount)}
          icon={PackageX}
          tone={summary.lowStockCount > 0 ? "danger" : "default"}
          helpText="Below 5 units"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent sales</CardTitle>
              <CardDescription>The latest transactions across your shop.</CardDescription>
            </div>
            <Link href="/dashboard/sales" className="text-sm font-medium text-emerald-700 hover:underline">
              Record a sale
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {recentSales.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-500">
                No sales recorded yet today. Record your first sale to see it here.
              </p>
            ) : (
              <Table>
                <THead>
                  <TR>
                    <TH>Product</TH>
                    <TH>Qty</TH>
                    <TH>Amount</TH>
                    <TH>Time</TH>
                  </TR>
                </THead>
                <TBody>
                  {recentSales.map((sale) => (
                    <TR key={sale.id}>
                      <TD className="font-medium text-slate-900">{sale.product?.name ?? "—"}</TD>
                      <TD>{sale.quantity}</TD>
                      <TD>{formatCurrency(sale.total_amount)}</TD>
                      <TD className="text-slate-400">{formatDateTime(sale.sold_at)}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Low-stock alerts</CardTitle>
            <CardDescription>Fewer than 5 units left.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {lowStock.length === 0 ? (
              <p className="text-sm text-slate-500">
                Every product is comfortably stocked. Nothing needs restocking right now.
              </p>
            ) : (
              lowStock.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between rounded-md border border-slate-100 px-3 py-2"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">{product.name}</p>
                    <p className="text-xs text-slate-400">{product.quantity} left</p>
                  </div>
                  <Badge tone={product.quantity === 0 ? "danger" : "warning"}>
                    {product.quantity === 0 ? "Out of stock" : "Low stock"}
                  </Badge>
                </div>
              ))
            )}
            <Link
              href="/dashboard/inventory"
              className="block pt-1 text-sm font-medium text-emerald-700 hover:underline"
            >
              Go to inventory
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
