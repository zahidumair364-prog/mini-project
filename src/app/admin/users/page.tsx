import { requireRole } from "@/lib/auth";
import { getAllUsers, getAllShopsForSelect } from "@/lib/data/admin";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CreateUserForm } from "@/components/admin/create-user-form";
import { UsersTable } from "@/components/admin/users-table";

export default async function AdminUsersPage() {
  const admin = await requireRole(["admin"], "/login/admin");
  const [users, shops] = await Promise.all([getAllUsers(), getAllShopsForSelect()]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">User accounts</h2>
        <p className="text-sm text-slate-500">
          Create shop owners, cashiers, and fellow administrators, and manage access.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create an account</CardTitle>
          <CardDescription>The person can sign in immediately with these credentials.</CardDescription>
        </CardHeader>
        <CardContent>
          <CreateUserForm shops={shops} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All accounts</CardTitle>
          <CardDescription>{users.length} total.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <UsersTable users={users} currentUserId={admin.id} />
        </CardContent>
      </Card>
    </div>
  );
}
