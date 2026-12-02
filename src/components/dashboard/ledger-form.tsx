"use client";

import { useRef } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { addLedgerEntry } from "@/app/dashboard/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Alert } from "@/components/ui/alert";
import { todayISO } from "@/lib/utils";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? "Saving…" : "Add entry"}
    </Button>
  );
}

export function LedgerForm() {
  const [state, formAction] = useFormState(addLedgerEntry, undefined);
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
        <Label htmlFor="entryType">Type</Label>
        <Select id="entryType" name="entryType" defaultValue="cash_in">
          <option value="cash_in">Cash in</option>
          <option value="expense">Expense</option>
        </Select>
      </div>
      <div>
        <Label htmlFor="amount">Amount (₹)</Label>
        <Input id="amount" name="amount" type="number" min={0.01} step="0.01" required />
      </div>
      <div>
        <Label htmlFor="description">Description</Label>
        <Input id="description" name="description" placeholder="e.g. Electricity bill" />
      </div>
      <div>
        <Label htmlFor="entryDate">Date</Label>
        <Input id="entryDate" name="entryDate" type="date" defaultValue={todayISO()} />
      </div>
      <SubmitButton />
    </form>
  );
}
