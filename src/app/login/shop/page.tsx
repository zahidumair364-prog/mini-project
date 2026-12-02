"use client";

import { useFormState, useFormStatus } from "react-dom";
import Link from "next/link";
import { Store } from "lucide-react";
import { signInShop } from "@/lib/auth-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? "Signing in…" : "Sign in"}
    </Button>
  );
}

export default function ShopLoginPage() {
  const [state, formAction] = useFormState(signInShop, undefined);

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 rounded-md bg-emerald-50 p-2.5 text-emerald-700">
            <Store className="h-5 w-5" />
          </div>
          <p className="font-serif text-xl font-semibold text-slate-900">Stock Mate</p>
          <p className="text-sm text-slate-500">Shop sign in</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Welcome back</CardTitle>
            <CardDescription>Sign in to manage your shop&apos;s stock and sales.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={formAction} className="space-y-4">
              {state?.message && (
                <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert>
              )}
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
                  autoComplete="current-password"
                />
              </div>
              <SubmitButton />
            </form>
          </CardContent>
        </Card>

        <p className="mt-4 text-center text-sm text-slate-500">
          New shop?{" "}
          <Link href="/login/shop/register" className="font-medium text-emerald-700 hover:underline">
            Register your shop
          </Link>
        </p>
        <p className="mt-2 text-center text-xs text-slate-400">
          System administrator?{" "}
          <Link href="/login/admin" className="underline hover:text-slate-600">
            Admin sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
