import Link from "next/link";
import { Store, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="w-full max-w-md text-center">
        <p className="font-serif text-2xl font-semibold tracking-tight text-slate-900">
          Stock Mate
        </p>
        <p className="mt-1 text-sm text-slate-500">
          Smart stock and money manager for micro-retail shops
        </p>

        <div className="mt-8 grid gap-3">
          <Link href="/login/shop">
            <Card className="flex items-center gap-3 p-4 text-left transition-colors hover:border-emerald-600">
              <div className="rounded-md bg-emerald-50 p-2 text-emerald-700">
                <Store className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-900">Shop sign in</p>
                <p className="text-xs text-slate-500">For shop owners and cashiers</p>
              </div>
            </Card>
          </Link>

          <Link href="/login/admin">
            <Card className="flex items-center gap-3 p-4 text-left transition-colors hover:border-slate-900">
              <div className="rounded-md bg-slate-100 p-2 text-slate-700">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-900">Admin sign in</p>
                <p className="text-xs text-slate-500">For system administrators</p>
              </div>
            </Card>
          </Link>
        </div>
      </div>
    </main>
  );
}
