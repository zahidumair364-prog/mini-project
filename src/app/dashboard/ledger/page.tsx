import { requireRole } from "@/lib/auth";
import { getLedgerEntries, getKhataEntries, getKhataBalances } from "@/lib/data/dashboard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { LedgerForm } from "@/components/dashboard/ledger-form";
import { KhataForm } from "@/components/dashboard/khata-form";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";

export default async function LedgerPage() {
  const profile = await requireRole(["owner", "cashier"], "/login/shop");
  const shopId = profile.shop_id!;

  const [ledgerEntries, khataEntries, khataBalances] = await Promise.all([
    getLedgerEntries(shopId, 30),
    getKhataEntries(shopId, 30),
    getKhataBalances(shopId),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Cash & expenses</h2>
        <p className="text-sm text-slate-500">
          Log cash coming in and operating expenses to keep your daily cash-in-hand accurate.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Add entry</CardTitle>
          </CardHeader>
          <CardContent>
            <LedgerForm />
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent entries</CardTitle>
            <CardDescription>Last 30 entries, most recent first.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {ledgerEntries.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-slate-500">
                No cash or expense entries yet.
              </p>
            ) : (
              <Table>
                <THead>
                  <TR>
                    <TH>Date</TH>
                    <TH>Type</TH>
                    <TH>Description</TH>
                    <TH>Amount</TH>
                  </TR>
                </THead>
                <TBody>
                  {ledgerEntries.map((entry) => (
                    <TR key={entry.id}>
                      <TD className="text-slate-500">{formatDate(entry.entry_date)}</TD>
                      <TD>
                        <Badge tone={entry.entry_type === "cash_in" ? "success" : "warning"}>
                          {entry.entry_type === "cash_in" ? "Cash in" : "Expense"}
                        </Badge>
                      </TD>
                      <TD>{entry.description || "—"}</TD>
                      <TD className="font-medium text-slate-900">{formatCurrency(entry.amount)}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="text-xl font-semibold text-slate-900">Customer credit (Khata)</h2>
        <p className="text-sm text-slate-500">
          Track what regular customers owe you and payments as they come in.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Add khata entry</CardTitle>
          </CardHeader>
          <CardContent>
            <KhataForm />
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Outstanding balances</CardTitle>
              <CardDescription>Customers who currently owe your shop money.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {khataBalances.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-slate-500">
                  No outstanding customer credit right now.
                </p>
              ) : (
                <Table>
                  <THead>
                    <TR>
                      <TH>Customer</TH>
                      <TH>Phone</TH>
                      <TH>Balance owed</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {khataBalances.map((b) => (
                      <TR key={b.customer_name}>
                        <TD className="font-medium text-slate-900">{b.customer_name}</TD>
                        <TD className="text-slate-500">{b.phone || "—"}</TD>
                        <TD className="font-medium text-amber-700">{formatCurrency(b.balance)}</TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent khata entries</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {khataEntries.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-slate-500">No entries yet.</p>
              ) : (
                <Table>
                  <THead>
                    <TR>
                      <TH>When</TH>
                      <TH>Customer</TH>
                      <TH>Type</TH>
                      <TH>Amount</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {khataEntries.map((entry) => (
                      <TR key={entry.id}>
                        <TD className="text-slate-500">{formatDateTime(entry.created_at)}</TD>
                        <TD>{entry.customer_name}</TD>
                        <TD>
                          <Badge tone={entry.entry_type === "credit_given" ? "warning" : "success"}>
                            {entry.entry_type === "credit_given" ? "Credit given" : "Payment"}
                          </Badge>
                        </TD>
                        <TD className="font-medium text-slate-900">{formatCurrency(entry.amount)}</TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
