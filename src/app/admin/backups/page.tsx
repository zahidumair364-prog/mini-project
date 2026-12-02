import { requireRole } from "@/lib/auth";
import { getBackupAuditLogs } from "@/lib/data/admin";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Alert } from "@/components/ui/alert";
import { BackupTriggerForm } from "@/components/admin/backup-trigger-form";
import { formatDateTime } from "@/lib/utils";

export default async function AdminBackupsPage() {
  await requireRole(["admin"], "/login/admin");
  const logs = await getBackupAuditLogs(50);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Database backups</h2>
        <p className="text-sm text-slate-500">
          Supabase takes automatic daily backups on paid projects. Use this page to log manual
          checkpoints around risky changes, such as a bulk price update or migration.
        </p>
      </div>

      <Alert tone="info">
        This panel records an audited checkpoint; it does not itself run pg_dump. Wire real,
        automated backups through Supabase&apos;s Point-in-Time Recovery (paid plans) or a scheduled
        Edge Function that calls the Supabase Management API with an organization token kept out of
        this app. See the README for the recommended setup.
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle>Log a checkpoint</CardTitle>
          <CardDescription>Creates a timestamped, audited record.</CardDescription>
        </CardHeader>
        <CardContent>
          <BackupTriggerForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Checkpoint history</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {logs.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">No checkpoints logged yet.</p>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>When</TH>
                  <TH>Note</TH>
                </TR>
              </THead>
              <TBody>
                {logs.map((log) => (
                  <TR key={log.id}>
                    <TD className="text-slate-500">{formatDateTime(log.created_at)}</TD>
                    <TD>{(log.details as { note?: string })?.note || "—"}</TD>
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
