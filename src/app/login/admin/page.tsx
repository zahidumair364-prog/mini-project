"use client";

import { useFormState, useFormStatus } from "react-dom";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { signInAdmin } from "@/lib/auth-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" variant="secondary" disabled={pending}>
      {pending ? "Verifying…" : "Sign in as administrator"}
    </Button>
  );
}

export default function AdminLoginPage() {
  const [state, formAction] = useFormState(signInAdmin, undefined);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-900 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 rounded-md bg-slate-800 p-2.5 text-slate-200">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <p className="font-serif text-xl font-semibold text-white">Stock Mate</p>
          <p className="text-sm text-slate-400">System administrator sign-in</p>
        </div>

        <Card className="border-slate-700 bg-slate-800">
          <CardHeader className="border-slate-700">
            <CardTitle className="text-white">Restricted access</CardTitle>
            <CardDescription className="text-slate-400">
              This area is for system administrators only. All sign-ins are logged.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={formAction} className="space-y-4">
              {state?.message && (
                <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert>
              )}
              <div>
                <Label htmlFor="email" className="text-slate-300">
                  Admin email
                </Label>
                <Input id="email" name="email" type="email" required autoComplete="email" />
              </div>
              <div>
                <Label htmlFor="password" className="text-slate-300">
                  Password
                </Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                />
              </div>
              <SubmitButton />
            </form>
          </CardContent>
        </Card>

        <p className="mt-4 text-center text-xs text-slate-500">
          Not an administrator?{" "}
          <Link href="/login/shop" className="underline hover:text-slate-300">
            Go to shop sign-in
          </Link>
        </p>
      </div>
    </main>
  );
}
