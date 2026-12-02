"use client";

import { useMemo, useRef, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { recordSale } from "@/app/dashboard/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Alert } from "@/components/ui/alert";
import { formatCurrency } from "@/lib/utils";
import type { Product } from "@/lib/types";

function SubmitButton({ disabled }: { disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || disabled}>
      {pending ? "Recording…" : "Record sale"}
    </Button>
  );
}

export function RecordSaleForm({ products }: { products: Product[] }) {
  const [state, formAction] = useFormState(recordSale, undefined);
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const formRef = useRef<HTMLFormElement>(null);

  const selected = useMemo(() => products.find((p) => p.id === productId), [products, productId]);
  const [salePrice, setSalePrice] = useState(selected?.selling_price ?? 0);

  function handleProductChange(id: string) {
    setProductId(id);
    const product = products.find((p) => p.id === id);
    setSalePrice(product?.selling_price ?? 0);
  }

  const total = (Number(salePrice) || 0) * (Number(quantity) || 0);
  const outOfStock = products.length === 0;
  const exceedsStock = selected ? quantity > selected.quantity : false;

  return (
    <form
      ref={formRef}
      action={async (formData) => {
        await formAction(formData);
        formRef.current?.reset();
        setQuantity(1);
      }}
      className="space-y-4"
    >
      {state?.message && <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert>}

      {outOfStock ? (
        <Alert tone="warning">Add a product to your inventory before recording a sale.</Alert>
      ) : (
        <>
          <div>
            <Label htmlFor="productId">Product</Label>
            <Select
              id="productId"
              name="productId"
              value={productId}
              onChange={(e) => handleProductChange(e.target.value)}
            >
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} — {product.quantity} in stock
                </option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                name="quantity"
                type="number"
                min={1}
                max={selected?.quantity ?? undefined}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                required
              />
            </div>
            <div>
              <Label htmlFor="salePrice">Sale price (₹ / unit)</Label>
              <Input
                id="salePrice"
                name="salePrice"
                type="number"
                min={0}
                step="0.01"
                value={salePrice}
                onChange={(e) => setSalePrice(Number(e.target.value))}
                required
              />
            </div>
          </div>

          {exceedsStock && (
            <Alert tone="warning">
              Only {selected?.quantity} unit{selected?.quantity === 1 ? "" : "s"} left in stock.
            </Alert>
          )}

          <div className="flex items-center justify-between rounded-md bg-slate-50 px-4 py-3">
            <span className="text-sm text-slate-500">Total</span>
            <span className="text-lg font-semibold text-slate-900">{formatCurrency(total)}</span>
          </div>

          <SubmitButton disabled={exceedsStock} />
        </>
      )}
    </form>
  );
}
