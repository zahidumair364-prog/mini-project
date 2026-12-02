import { requireRole } from "@/lib/auth";
import { getProducts } from "@/lib/data/dashboard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AddProductForm } from "@/components/dashboard/add-product-form";
import { InventoryTable } from "@/components/dashboard/inventory-table";

export default async function InventoryPage() {
  const profile = await requireRole(["owner", "cashier"], "/login/shop");
  const products = await getProducts(profile.shop_id!);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Inventory</h2>
        <p className="text-sm text-slate-500">
          Track every product, its prices, and current stock level.
        </p>
      </div>

      <AddProductForm productCount={products.length} />

      <Card>
        <CardHeader>
          <CardTitle>Products</CardTitle>
          <CardDescription>
            Stock updates automatically after every sale. Items below 5 units are flagged.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <InventoryTable products={products} canDelete={profile.role === "owner"} />
        </CardContent>
      </Card>
    </div>
  );
}
