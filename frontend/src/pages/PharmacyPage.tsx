import { Pill, ShoppingCart } from "lucide-react";
import { FormEvent } from "react";

import { EmptyState } from "../components/common/EmptyState";
import { LoadingState } from "../components/common/LoadingState";
import { PageHeader } from "../components/common/PageHeader";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Select } from "../components/ui/select";
import { Textarea } from "../components/ui/textarea";
import { useAuth } from "../context/AuthContext";
import { useResource } from "../hooks/useResource";
import { api } from "../lib/api";
import { formatMoney } from "../lib/utils";
import type { PharmacyItem, PharmacyOrder } from "../types";

export function PharmacyPage() {
  const { role } = useAuth();
  const items = useResource<PharmacyItem[]>("/pharmacy/items", false);
  const orders = useResource<PharmacyOrder[]>("/pharmacy/orders");
  const canManageStock = role === "admin" || role === "hospital";

  const createItem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    await api.post("/pharmacy/items", {
      ...payload,
      requires_prescription: Boolean(payload.requires_prescription),
    });
    event.currentTarget.reset();
    await items.reload();
  };

  const createOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await api.post("/pharmacy/orders", {
      prescription_id: form.get("prescription_id") || undefined,
      delivery_address: form.get("delivery_address"),
      items: [{ item_id: form.get("item_id"), quantity: form.get("quantity") }],
    });
    event.currentTarget.reset();
    await items.reload();
    await orders.reload();
  };

  const updateOrder = async (id: number, status: string) => {
    await api.patch(`/pharmacy/orders/${id}`, { status });
    await orders.reload();
  };

  return (
    <div>
      <PageHeader title="Pharmacy" description="Medicine stock, patient orders, and prescription-linked fulfillment." />
      <div className="grid gap-5 xl:grid-cols-[420px_1fr]">
        <div className="space-y-5">
          {canManageStock ? (
            <Card>
              <CardHeader>
                <CardTitle>Add stock item</CardTitle>
              </CardHeader>
              <CardContent>
                <form className="space-y-3" onSubmit={createItem}>
                  <div className="space-y-2">
                    <Label>Name</Label>
                    <Input name="name" required />
                  </div>
                  <div className="space-y-2">
                    <Label>Generic name</Label>
                    <Input name="generic_name" />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Stock</Label>
                      <Input name="stock" type="number" required />
                    </div>
                    <div className="space-y-2">
                      <Label>Price</Label>
                      <Input name="price" type="number" step="0.01" required />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-sm">
                    <input name="requires_prescription" type="checkbox" />
                    Requires prescription
                  </label>
                  <Button className="w-full" type="submit">Add item</Button>
                </form>
              </CardContent>
            </Card>
          ) : null}

          {role === "patient" ? (
            <Card>
              <CardHeader>
                <CardTitle>Place order</CardTitle>
              </CardHeader>
              <CardContent>
                <form className="space-y-3" onSubmit={createOrder}>
                  <div className="space-y-2">
                    <Label>Medicine</Label>
                    <Select name="item_id" required>
                      <option value="">Select item</option>
                      {items.data?.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} · {formatMoney(item.price)}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Quantity</Label>
                    <Input name="quantity" type="number" min={1} defaultValue={1} required />
                  </div>
                  <div className="space-y-2">
                    <Label>Prescription ID</Label>
                    <Input name="prescription_id" />
                  </div>
                  <div className="space-y-2">
                    <Label>Delivery address</Label>
                    <Textarea name="delivery_address" required />
                  </div>
                  <Button className="w-full" type="submit">
                    <ShoppingCart className="h-4 w-4" />
                    Place order
                  </Button>
                </form>
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Available medicines</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {items.loading ? <LoadingState label="Loading pharmacy stock" /> : null}
              {items.data?.length ? (
                items.data.map((item) => (
                  <div key={item.id} className="flex flex-col gap-2 rounded-lg border bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {item.generic_name ?? item.category} · {item.stock} in stock
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.requires_prescription ? <Badge tone="warning">Rx</Badge> : null}
                      <p className="font-semibold">{formatMoney(item.price)}</p>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState title="No stock" text="Pharmacy inventory will appear here." />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Orders</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {orders.data?.length ? (
                orders.data.map((order) => (
                  <div key={order.id} className="rounded-lg border bg-white p-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-medium">{order.patient_name ?? `Order #${order.id}`}</p>
                        <p className="text-sm text-muted-foreground">{order.delivery_address}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone="neutral">{order.status}</Badge>
                        <p className="font-semibold">{formatMoney(order.total_amount)}</p>
                      </div>
                    </div>
                    {canManageStock ? (
                      <div className="mt-3 flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => updateOrder(order.id, "packed")}>Packed</Button>
                        <Button variant="outline" size="sm" onClick={() => updateOrder(order.id, "delivered")}>Delivered</Button>
                      </div>
                    ) : null}
                  </div>
                ))
              ) : (
                <EmptyState title="No orders" text="Patient medicine orders will appear here." />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
