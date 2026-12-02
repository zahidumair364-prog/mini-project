"use client";

import { changeUserRole, toggleUserActive } from "@/app/admin/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { formatDate } from "@/lib/utils";
import type { UserWithShop } from "@/lib/data/admin";

export function UsersTable({ users, currentUserId }: { users: UserWithShop[]; currentUserId: string }) {
  if (users.length === 0) {
    return <p className="px-5 py-10 text-center text-sm text-slate-500">No user accounts yet.</p>;
  }

  return (
    <Table>
      <THead>
        <TR>
          <TH>Name</TH>
          <TH>Role</TH>
          <TH>Shop</TH>
          <TH>Status</TH>
          <TH>Joined</TH>
          <TH className="text-right">Actions</TH>
        </TR>
      </THead>
      <TBody>
        {users.map((user) => {
          const isSelf = user.id === currentUserId;
          return (
            <TR key={user.id}>
              <TD className="font-medium text-slate-900">{user.full_name || "—"}</TD>
              <TD>
                <form action={changeUserRole} className="flex items-center gap-2">
                  <input type="hidden" name="userId" value={user.id} />
                  <Select
                    name="role"
                    defaultValue={user.role}
                    className="h-8 w-32 text-xs"
                    disabled={isSelf}
                    onChange={(e) => e.currentTarget.form?.requestSubmit()}
                  >
                    <option value="owner">Owner</option>
                    <option value="cashier">Cashier</option>
                    <option value="admin">Admin</option>
                  </Select>
                </form>
              </TD>
              <TD className="text-slate-500">{user.shop_name ?? "—"}</TD>
              <TD>
                <Badge tone={user.is_active ? "success" : "danger"}>
                  {user.is_active ? "Active" : "Disabled"}
                </Badge>
              </TD>
              <TD className="text-slate-400">{formatDate(user.created_at)}</TD>
              <TD className="text-right">
                {!isSelf && (
                  <form action={toggleUserActive} className="inline">
                    <input type="hidden" name="userId" value={user.id} />
                    <input type="hidden" name="nextActive" value={(!user.is_active).toString()} />
                    <Button
                      type="submit"
                      size="sm"
                      variant={user.is_active ? "secondary" : "primary"}
                    >
                      {user.is_active ? "Disable" : "Enable"}
                    </Button>
                  </form>
                )}
              </TD>
            </TR>
          );
        })}
      </TBody>
    </Table>
  );
}
