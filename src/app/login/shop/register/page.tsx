"use client";

import { useFormState, useFormStatus } from "react-dom";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { registerShop } from "@/lib/auth-actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? "Creating account…" : "Create shop account"}
    </Button>
  );
}

export default function RegisterShopPage() {
  const [state, formAction] = useFormState(registerShop, undefined);

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <p className="font-serif text-xl font-semibold text-slate-900">Stock Mate</p>
          <p className="text-sm text-slate-500">Register your shop</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Set up your shop</CardTitle>
            <CardDescription>Takes under a minute. You can add products right after.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={formAction} className="space-y-4">
              {state?.message && (
                <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert>
              )}
              <div>
                <Label htmlFor="shopName">Shop name</Label>
                <Input id="shopName" name="shopName" required placeholder="e.g. Sharma General Store" />
              </div>
              <div>
                <Label htmlFor="fullName">Your name</Label>
                <Input id="fullName" name="fullName" required />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" required autoComplete="email" />
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
              </div>
              <SubmitButton />
            </form>
          </CardContent>
        </Card>

        <p className="mt-4 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link href="/login/shop" className="font-medium text-emerald-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
