"use client";

import { Fragment, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { PackagePlus, Pencil, Trash2 } from "lucide-react";
import { restockProduct, updateProduct, deleteProduct } from "@/app/dashboard/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Alert } from "@/components/ui/alert";
import { formatCurrency, isLowStock } from "@/lib/utils";
import type { Product } from "@/lib/types";

function TinySubmit({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Saving…" : children}
    </Button>
  );
}

function RestockRow({ product, onDone }: { product: Product; onDone: () => void }) {
  const [state, formAction] = useFormState(restockProduct, undefined);

  return (
    <TR className="bg-slate-50/60">
      <TD colSpan={6}>
        <form action={formAction} className="flex flex-wrap items-end gap-3 py-1">
          <input type="hidden" name="productId" value={product.id} />
          <div>
            <label className="mb-1 block text-xs text-slate-500">Units received</label>
            <Input name="quantity" type="number" min={1} required className="h-9 w-28" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-500">Note (optional)</label>
            <Input name="note" placeholder="e.g. From supplier" className="h-9 w-48" />
          </div>
          <TinySubmit>Save stock</TinySubmit>
          <Button type="button" size="sm" variant="ghost" onClick={onDone}>
            Cancel
          </Button>
          {state?.message && !state.ok && (
            <div className="w-full">
              <Alert tone="danger">{state.message}</Alert>
            </div>
          )}
        </form>
      </TD>
    </TR>
  );
}

function EditRow({ product, onDone }: { product: Product; onDone: () => void }) {
  const [state, formAction] = useFormState(updateProduct, undefined);

  return (
    <TR className="bg-slate-50/60">
      <TD colSpan={6}>
        <form action={formAction} className="flex flex-wrap items-end gap-3 py-1">
          <input type="hidden" name="id" value={product.id} />
          <div>
            <label className="mb-1 block text-xs text-slate-500">Name</label>
            <Input name="name" defaultValue={product.name} required className="h-9 w-44" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-500">SKU</label>
            <Input name="sku" defaultValue={product.sku ?? ""} className="h-9 w-28" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-500">Purchase ₹</label>
            <Input
              name="purchasePrice"
              type="number"
              step="0.01"
              defaultValue={product.purchase_price}
              className="h-9 w-24"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-500">Selling ₹</label>
            <Input
              name="sellingPrice"
              type="number"
              step="0.01"
              defaultValue={product.selling_price}
              className="h-9 w-24"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-500">Low-stock below</label>
            <Input
              name="lowStockThreshold"
              type="number"
              min={1}
              defaultValue={product.low_stock_threshold}
              className="h-9 w-24"
            />
          </div>
          <TinySubmit>Save changes</TinySubmit>
          <Button type="button" size="sm" variant="ghost" onClick={onDone}>
            Cancel
          </Button>
          {state?.message && !state.ok && (
            <div className="w-full">
              <Alert tone="danger">{state.message}</Alert>
            </div>
          )}
        </form>
      </TD>
    </TR>
  );
}

export function InventoryTable({ products, canDelete }: { products: Product[]; canDelete: boolean }) {
  const [activeRow, setActiveRow] = useState<{ id: string; mode: "restock" | "edit" } | null>(null);

  if (products.length === 0) {
    return (
      <p className="px-5 py-10 text-center text-sm text-slate-500">
        No products yet. Add your first product to start tracking stock.
      </p>
    );
  }

  return (
    <Table>
      <THead>
        <TR>
          <TH>Product</TH>
          <TH>Purchase price</TH>
          <TH>Selling price</TH>
          <TH>Stock</TH>
          <TH>Status</TH>
          <TH className="text-right">Actions</TH>
        </TR>
      </THead>
      <TBody>
        {products.map((product) => {
          const low = isLowStock(product.quantity, product.low_stock_threshold);
          const isActive = activeRow?.id === product.id;

          return (
            <Fragment key={product.id}>
              <TR>
                <TD className="font-medium text-slate-900">
                  {product.name}
                  {product.sku && <span className="ml-2 text-xs text-slate-400">#{product.sku}</span>}
                </TD>
                <TD>{formatCurrency(product.purchase_price)}</TD>
                <TD>{formatCurrency(product.selling_price)}</TD>
                <TD className="tabular-nums">{product.quantity}</TD>
                <TD>
                  {product.quantity === 0 ? (
                    <Badge tone="danger">Out of stock</Badge>
                  ) : low ? (
                    <Badge tone="warning">Low stock</Badge>
                  ) : (
                    <Badge tone="success">In stock</Badge>
                  )}
                </TD>
                <TD>
                  <div className="flex justify-end gap-1.5">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setActiveRow(isActive && activeRow?.mode === "restock" ? null : { id: product.id, mode: "restock" })
                      }
                    >
                      <PackagePlus className="h-3.5 w-3.5" />
                      Restock
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        setActiveRow(isActive && activeRow?.mode === "edit" ? null : { id: product.id, mode: "edit" })
                      }
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    {canDelete && (
                      <form action={deleteProduct}>
                        <input type="hidden" name="id" value={product.id} />
                        <Button
                          type="submit"
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </form>
                    )}
                  </div>
                </TD>
              </TR>
              {isActive && activeRow?.mode === "restock" && (
                <RestockRow key={`${product.id}-restock`} product={product} onDone={() => setActiveRow(null)} />
              )}
              {isActive && activeRow?.mode === "edit" && (
                <EditRow key={`${product.id}-edit`} product={product} onDone={() => setActiveRow(null)} />
              )}
            </Fragment>
          );
        })}
      </TBody>
    </Table>
  );
}
