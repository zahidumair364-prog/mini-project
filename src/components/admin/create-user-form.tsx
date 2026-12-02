"use client";

import { useRef, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { createUser } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Alert } from "@/components/ui/alert";
import type { Role } from "@/lib/types";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Creating…" : "Create account"}
    </Button>
  );
}

export function CreateUserForm({ shops }: { shops: { id: string; name: string }[] }) {
  const [state, formAction] = useFormState(createUser, undefined);
  const [role, setRole] = useState<Role>("owner");
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      action={async (formData) => {
        await formAction(formData);
        formRef.current?.reset();
      }}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
    >
      {state?.message && (
        <div className="sm:col-span-2">
          <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert>
        </div>
      )}

      <div>
        <Label htmlFor="fullName">Full name</Label>
        <Input id="fullName" name="fullName" required />
      </div>
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" required />
      </div>
      <div>
        <Label htmlFor="password">Temporary password</Label>
        <Input id="password" name="password" type="password" minLength={8} required />
      </div>
      <div>
        <Label htmlFor="role">Role</Label>
        <Select id="role" name="role" value={role} onChange={(e) => setRole(e.target.value as Role)}>
          <option value="owner">Shop owner</option>
          <option value="cashier">Cashier</option>
          <option value="admin">Administrator</option>
        </Select>
      </div>

      {role === "cashier" && (
        <div className="sm:col-span-2">
          <Label htmlFor="shopId">Assign to shop</Label>
          <Select id="shopId" name="shopId" defaultValue="" required>
            <option value="" disabled>
              Choose a shop
            </option>
            {shops.map((shop) => (
              <option key={shop.id} value={shop.id}>
                {shop.name}
              </option>
            ))}
          </Select>
        </div>
      )}

      {role === "owner" && (
        <div className="sm:col-span-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="newShopName">New shop name</Label>
            <Input id="newShopName" name="newShopName" placeholder="Leave blank to attach to an existing shop" />
          </div>
          <div>
            <Label htmlFor="shopId">Or attach to existing shop</Label>
            <Select id="shopId" name="shopId" defaultValue="">
              <option value="">— None —</option>
              {shops.map((shop) => (
                <option key={shop.id} value={shop.id}>
                  {shop.name}
                </option>
              ))}
            </Select>
          </div>
        </div>
      )}

      {role === "admin" && (
        <div className="sm:col-span-2">
          <Alert tone="info">Administrators are not attached to a shop and can see every shop&apos;s data.</Alert>
        </div>
      )}

      <div className="sm:col-span-2">
        <SubmitButton />
      </div>
    </form>
  );
}
