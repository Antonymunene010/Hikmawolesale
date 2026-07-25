"use client";

import React, { useState, useEffect } from "react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Truck, MapPin, Phone, CheckCircle, UserCheck } from "lucide-react";

interface UserDriver {
  id: string;
  name: string;
  phone: string;
}

interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  totalAmount: number;
  createdAt: string;
  assignedDelivery?: UserDriver | null;
  customer?: {
    location: string;
  } | null;
  items: Array<{
    productName: string;
    quantity: number;
    unit: string;
  }>;
}

export const DeliveryQueue: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [drivers, setDrivers] = useState<UserDriver[]>([]);
  const [selectedDriverMap, setSelectedDriverMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDeliveries();
    fetchDrivers();
  }, []);

  const fetchDrivers = async () => {
    try {
      const res = await fetch("/api/users?role=DELIVERY");
      const data = await res.json();
      setDrivers(data.users || []);
    } catch (err) {
      console.error("Fetch drivers error:", err);
    }
  };

  const fetchDeliveries = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/orders");
      const data = await res.json();
      const deliveryOrders = (data.orders || []).filter(
        (o: Order) => o.status === "PACKED" || o.status === "OUT_FOR_DELIVERY" || o.status === "DELIVERED"
      );
      setOrders(deliveryOrders);
    } catch (err) {
      console.error("Fetch deliveries error:", err);
    } finally {
      setLoading(false);
    }
  };

  const updateDeliveryStatus = async (orderId: string, status: string) => {
    try {
      const assignedDeliveryId = selectedDriverMap[orderId] || undefined;
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, assignedDeliveryId }),
      });
      if (res.ok) {
        fetchDeliveries();
      }
    } catch (err) {
      console.error("Update delivery status error:", err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-6">
      {/* Top Banner */}
      <div className="card p-5 flex items-center justify-between animate-fadeIn">
        <div className="flex items-center space-x-3.5">
          <div className="bg-purple-600 text-white p-3 rounded-xl shadow-sm">
            <Truck className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-zinc-900">Delivery Dispatch & Tracking</h2>
            <p className="text-xs text-zinc-400 font-medium">Assign Delivery Drivers & Track Routes</p>
          </div>
        </div>
      </div>

      {/* Delivery Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-full py-12 text-center text-zinc-400 font-medium text-sm">
            Loading deliveries...
          </div>
        ) : orders.length === 0 ? (
          <div className="col-span-full py-12 text-center text-zinc-400 font-medium text-sm card p-8">
            No active deliveries found.
          </div>
        ) : (
          orders.map((order, idx) => {
            const isPacked = order.status === "PACKED";
            const isInTransit = order.status === "OUT_FOR_DELIVERY";
            const isDelivered = order.status === "DELIVERED";

            return (
              <div
                key={order.id}
                className={`card card-hover p-5 space-y-4 flex flex-col justify-between animate-fadeIn delay-${Math.min(idx + 1, 5)}`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-3 border-b border-zinc-100/80">
                    <span className="font-mono font-bold text-xs text-zinc-900">{order.orderNumber}</span>
                    <span
                      className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full flex items-center badge-dot ${
                        isDelivered
                          ? "badge-dot-emerald bg-emerald-50 text-emerald-700"
                          : isInTransit
                          ? "badge-dot-purple bg-purple-50 text-purple-700"
                          : "badge-dot-amber bg-amber-50 text-amber-700"
                      }`}
                    >
                      {order.status.replace(/_/g, " ")}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="font-semibold text-zinc-900 text-sm">{order.customerName}</div>
                    <div className="flex items-center text-xs text-zinc-500 space-x-1.5 font-medium">
                      <Phone className="h-3.5 w-3.5 text-zinc-400" />
                      <span className="font-mono">{order.customerPhone}</span>
                    </div>
                    <div className="flex items-center text-xs text-zinc-500 space-x-1.5 font-medium">
                      <MapPin className="h-3.5 w-3.5 text-purple-500" />
                      <span>{order.customer?.location || "Lamu Waterfront"}</span>
                    </div>
                  </div>

                  {/* Driver Info or Driver Assign Selector */}
                  <div className="pt-2">
                    {order.assignedDelivery ? (
                      <div className="p-2.5 bg-purple-50/70 rounded-xl text-xs flex items-center justify-between text-purple-900">
                        <div className="flex items-center space-x-1.5 font-semibold">
                          <UserCheck className="h-3.5 w-3.5 text-purple-600" />
                          <span>Rider: {order.assignedDelivery.name}</span>
                        </div>
                        <span className="font-mono text-[11px] text-purple-700">{order.assignedDelivery.phone}</span>
                      </div>
                    ) : isPacked && drivers.length > 0 ? (
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-zinc-600 block">Assign Delivery Driver</label>
                        <select
                          value={selectedDriverMap[order.id] || ""}
                          onChange={(e) =>
                            setSelectedDriverMap((prev) => ({ ...prev, [order.id]: e.target.value }))
                          }
                          className="w-full text-xs p-2 input-clean font-medium text-zinc-900"
                        >
                          <option value="">-- Select Rider / Driver --</option>
                          {drivers.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name} ({d.phone})
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : null}
                  </div>

                  <div className="pt-2 border-t border-zinc-100/80 space-y-1">
                    <div className="text-xs font-semibold text-zinc-600">Items to Deliver:</div>
                    <ul className="text-xs text-zinc-500 space-y-1 pl-1">
                      {order.items.map((it, i) => (
                        <li key={i} className="flex justify-between">
                          <span>{it.productName}</span>
                          <span className="font-semibold text-zinc-800 font-mono">{it.quantity} {it.unit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-3 border-t border-zinc-100/80 space-y-2.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-zinc-400 font-semibold uppercase text-[10px]">Total Value</span>
                    <span className="font-bold text-zinc-900 font-mono">{formatCurrency(order.totalAmount)}</span>
                  </div>

                  {isPacked && (
                    <button
                      onClick={() => updateDeliveryStatus(order.id, "OUT_FOR_DELIVERY")}
                      className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-semibold text-xs flex items-center justify-center space-x-1.5 shadow-md transition-all active:scale-[0.98]"
                    >
                      <Truck className="h-3.5 w-3.5" />
                      <span>Dispatch / Out for Delivery</span>
                    </button>
                  )}

                  {isInTransit && (
                    <button
                      onClick={() => updateDeliveryStatus(order.id, "DELIVERED")}
                      className="w-full py-2.5 gradient-primary text-white rounded-xl font-semibold text-xs flex items-center justify-center space-x-1.5 shadow-md glow-primary transition-all active:scale-[0.98]"
                    >
                      <CheckCircle className="h-3.5 w-3.5" />
                      <span>Mark Delivered</span>
                    </button>
                  )}

                  {isDelivered && (
                    <div className="text-center py-2.5 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-xl flex items-center justify-center space-x-1.5">
                      <CheckCircle className="h-3.5 w-3.5" />
                      <span>Delivered {formatDate(order.createdAt)}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
