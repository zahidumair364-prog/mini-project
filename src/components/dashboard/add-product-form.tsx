"use client";

import { useRef, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { Plus, X } from "lucide-react";
import { addProduct } from "@/app/dashboard/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Adding…" : "Add product"}
    </Button>
  );
}

export function AddProductForm({ productCount }: { productCount: number }) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useFormState(addProduct, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  if (!open) {
    return (
      <Button size="sm" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />
        Add product
      </Button>
    );
  }

  return (
    <Card className="mb-6">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Add a product</CardTitle>
          <CardDescription>{productCount}/25 products used on your plan.</CardDescription>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setOpen(false)} aria-label="Close">
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent>
        <form
          ref={formRef}
          action={async (formData) => {
            await formAction(formData);
            formRef.current?.reset();
          }}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {state?.message && (
            <div className="sm:col-span-2 lg:col-span-3">
              <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert>
            </div>
          )}
          <div>
            <Label htmlFor="name">Product name</Label>
            <Input id="name" name="name" required placeholder="e.g. Parle-G 100g" />
          </div>
          <div>
            <Label htmlFor="sku">SKU / code (optional)</Label>
            <Input id="sku" name="sku" placeholder="e.g. PG-100" />
          </div>
          <div>
            <Label htmlFor="quantity">Starting quantity</Label>
            <Input id="quantity" name="quantity" type="number" min={0} required defaultValue={0} />
          </div>
          <div>
            <Label htmlFor="purchasePrice">Purchase price (₹)</Label>
            <Input
              id="purchasePrice"
              name="purchasePrice"
              type="number"
              min={0}
              step="0.01"
              required
            />
          </div>
          <div>
            <Label htmlFor="sellingPrice">Selling price (₹)</Label>
            <Input id="sellingPrice" name="sellingPrice" type="number" min={0} step="0.01" required />
          </div>
          <div>
            <Label htmlFor="lowStockThreshold">Low-stock alert below</Label>
            <Input
              id="lowStockThreshold"
              name="lowStockThreshold"
              type="number"
              min={1}
              defaultValue={5}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <SubmitButton />
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
