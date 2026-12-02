"use client";

import { useRef } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { triggerBackupCheckpoint } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Logging…" : "Log backup checkpoint"}
    </Button>
  );
}

export function BackupTriggerForm() {
  const [state, formAction] = useFormState(triggerBackupCheckpoint, undefined);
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
        <Label htmlFor="note">Reason (optional)</Label>
        <Input id="note" name="note" placeholder="e.g. Before monthly price update" />
      </div>
      <SubmitButton />
    </form>
  );
}
