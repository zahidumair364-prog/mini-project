"use client";

import { useRef } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { addKhataEntry } from "@/app/dashboard/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Alert } from "@/components/ui/alert";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? "Saving…" : "Add khata entry"}
    </Button>
  );
}

export function KhataForm() {
  const [state, formAction] = useFormState(addKhataEntry, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      action={async (formData) => {
        await formAction(formData);
        formRef.current?.reset();
      }}
      className="space-y-4"
    >
      {state?.message && <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert>}
      <div>
        <Label htmlFor="customerName">Customer name</Label>
        <Input id="customerName" name="customerName" required />
      </div>
      <div>
        <Label htmlFor="phone">Phone (optional)</Label>
        <Input id="phone" name="phone" type="tel" />
      </div>
      <div>
        <Label htmlFor="entryType">Entry type</Label>
        <Select id="entryType" name="entryType" defaultValue="credit_given">
          <option value="credit_given">Credit given (they owe you)</option>
          <option value="payment_received">Payment received</option>
        </Select>
      </div>
      <div>
        <Label htmlFor="amount">Amount (₹)</Label>
        <Input id="amount" name="amount" type="number" min={0.01} step="0.01" required />
      </div>
      <div>
        <Label htmlFor="note">Note (optional)</Label>
        <Input id="note" name="note" placeholder="e.g. Rice and oil" />
      </div>
      <SubmitButton />
    </form>
  );
}
