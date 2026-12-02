import { requireRole } from "@/lib/auth";
import { getProducts, getTodaySales } from "@/lib/data/dashboard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { RecordSaleForm } from "@/components/dashboard/record-sale-form";
import { formatCurrency, formatDateTime } from "@/lib/utils";

export default async function SalesPage() {
  const profile = await requireRole(["owner", "cashier"], "/login/shop");
  const shopId = profile.shop_id!;

  const [products, todaySales] = await Promise.all([getProducts(shopId), getTodaySales(shopId)]);
  const inStockProducts = products.filter((p) => p.quantity > 0);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-1">
        <CardHeader>
          <CardTitle>Record a sale</CardTitle>
          <CardDescription>Stock updates the moment you save.</CardDescription>
        </CardHeader>
        <CardContent>
          <RecordSaleForm products={inStockProducts} />
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Today&apos;s sales</CardTitle>
          <CardDescription>
            {todaySales.length} sale{todaySales.length === 1 ? "" : "s"} recorded so far today.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {todaySales.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">
              Nothing sold yet today. Sales you record will show up here instantly.
            </p>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Product</TH>
                  <TH>Qty</TH>
                  <TH>Price / unit</TH>
                  <TH>Total</TH>
                  <TH>Time</TH>
                </TR>
              </THead>
              <TBody>
                {todaySales.map((sale) => (
                  <TR key={sale.id}>
                    <TD className="font-medium text-slate-900">{sale.product?.name ?? "—"}</TD>
                    <TD>{sale.quantity}</TD>
                    <TD>{formatCurrency(sale.sale_price)}</TD>
                    <TD>{formatCurrency(sale.total_amount)}</TD>
                    <TD className="text-slate-400">{formatDateTime(sale.sold_at)}</TD>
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
