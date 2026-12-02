import { requireRole } from "@/lib/auth";
import { getDailySummary, getLowStockProducts, getTodaySales } from "@/lib/data/dashboard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PrintButton } from "@/components/dashboard/print-button";
import { formatCurrency, formatDate } from "@/lib/utils";

export default async function SummaryPage() {
  const profile = await requireRole(["owner", "cashier"], "/login/shop");
  const shopId = profile.shop_id!;

  const [summary, lowStock, sales] = await Promise.all([
    getDailySummary(shopId),
    getLowStockProducts(shopId),
    getTodaySales(shopId),
  ]);

  const productsSoldCount = new Set(sales.map((s) => s.product_id)).size;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between print:hidden">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Daily summary</h2>
          <p className="text-sm text-slate-500">A report card for today&apos;s performance.</p>
        </div>
        <PrintButton />
      </div>

      <Card className="print:border-none print:shadow-none">
        <CardHeader>
          <CardTitle>End-of-day report</CardTitle>
          <CardDescription>{formatDate(summary.date)}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <SummaryStat label="Total revenue" value={formatCurrency(summary.revenue)} />
            <SummaryStat label="Cost of goods sold" value={formatCurrency(summary.costOfGoodsSold)} />
            <SummaryStat
              label="Estimated profit"
              value={formatCurrency(summary.estimatedProfit)}
              emphasize
            />
            <SummaryStat label="Other cash in" value={formatCurrency(summary.cashIn)} />
            <SummaryStat label="Expenses" value={formatCurrency(summary.expenses)} />
            <SummaryStat label="Net cash in hand" value={formatCurrency(summary.netCash)} emphasize />
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-sm text-slate-600 sm:grid-cols-3">
            <p>
              <span className="font-medium text-slate-900">{summary.unitsSold}</span> units sold
            </p>
            <p>
              <span className="font-medium text-slate-900">{productsSoldCount}</span> products moved
            </p>
            <p>
              <span className="font-medium text-slate-900">{sales.length}</span> transactions
            </p>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="mb-2 text-sm font-medium text-slate-900">Restock alerts</h3>
            {lowStock.length === 0 ? (
              <p className="text-sm text-slate-500">All products are adequately stocked.</p>
            ) : (
              <ul className="space-y-1.5">
                {lowStock.map((product) => (
                  <li key={product.id} className="flex items-center justify-between text-sm">
                    <span className="text-slate-700">{product.name}</span>
                    <Badge tone={product.quantity === 0 ? "danger" : "warning"}>
                      {product.quantity} left
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SummaryStat({
  label,
  value,
  emphasize,
}: {
  label: string;
  value: string;
  emphasize?: boolean;
}) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`mt-0.5 font-semibold tabular-nums ${emphasize ? "text-emerald-700 text-lg" : "text-slate-900"}`}>
        {value}
      </p>
    </div>
  );
}
