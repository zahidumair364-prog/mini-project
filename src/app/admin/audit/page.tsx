import { requireRole } from "@/lib/auth";
import { getInventoryAuditTrail, type StockMovementAuditRow } from "@/lib/data/admin";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

const movementTone: Record<string, "success" | "warning" | "info"> = {
  restock: "success",
  sale: "info",
  adjustment: "warning",
};

export default async function AdminAuditPage() {
  await requireRole(["admin"], "/login/admin");
  const movements = await getInventoryAuditTrail(150);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Inventory audit</h2>
        <p className="text-sm text-slate-500">
          Every stock change across every shop — sales, restocks, and manual adjustments.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent stock movements</CardTitle>
          <CardDescription>Most recent 150 changes, newest first.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {movements.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">No stock movements recorded yet.</p>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>When</TH>
                  <TH>Shop</TH>
                  <TH>Product</TH>
                  <TH>Type</TH>
                  <TH>Change</TH>
                  <TH>Note</TH>
                </TR>
              </THead>
              <TBody>
                {movements.map((m: StockMovementAuditRow) => (
                  <TR key={m.id}>
                    <TD className="text-slate-400">{formatDateTime(m.created_at)}</TD>
                    <TD>{m.shop?.name ?? "—"}</TD>
                    <TD className="font-medium text-slate-900">{m.product?.name ?? "—"}</TD>
                    <TD>
                      <Badge tone={movementTone[m.movement_type] ?? "info"}>{m.movement_type}</Badge>
                    </TD>
                    <TD className={m.quantity_change >= 0 ? "text-emerald-700" : "text-red-600"}>
                      {m.quantity_change >= 0 ? "+" : ""}
                      {m.quantity_change}
                    </TD>
                    <TD className="text-slate-500">{m.note || "—"}</TD>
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
