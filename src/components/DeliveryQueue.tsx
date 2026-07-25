"use client";

import React, { useState, useEffect } from "react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Truck, MapPin, Phone, CheckCircle, Clock } from "lucide-react";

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
  assignedDelivery?: {
    id: string;
    name: string;
    phone: string;
  } | null;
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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDeliveries();
  }, []);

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
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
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
      <div className="bg-white p-5 rounded-3xl border border-slate-100 soft-shadow flex items-center justify-between">
        <div className="flex items-center space-x-3.5">
          <div className="bg-slate-900 text-purple-400 p-3 rounded-2xl shadow-sm">
            <Truck className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Delivery Dispatch & Tracking</h2>
            <p className="text-xs text-slate-400 font-medium">Lamu Town & Surrounding Island Routes</p>
          </div>
        </div>
      </div>

      {/* Delivery Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-full py-12 text-center text-slate-400 font-medium text-sm">
            Loading deliveries...
          </div>
        ) : orders.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-400 font-medium text-sm bg-white rounded-3xl border border-slate-100 p-8 soft-shadow">
            No active deliveries found.
          </div>
        ) : (
          orders.map((order) => {
            const isPacked = order.status === "PACKED";
            const isInTransit = order.status === "OUT_FOR_DELIVERY";
            const isDelivered = order.status === "DELIVERED";

            return (
              <div
                key={order.id}
                className="bg-white border border-slate-100 rounded-3xl p-5 space-y-4 flex flex-col justify-between soft-shadow hover:border-slate-200 transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <span className="font-mono font-bold text-xs text-slate-900">{order.orderNumber}</span>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                        isDelivered
                          ? "bg-emerald-50 text-emerald-700"
                          : isInTransit
                          ? "bg-purple-50 text-purple-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="font-bold text-slate-900 text-sm">{order.customerName}</div>
                    <div className="flex items-center text-xs text-slate-500 space-x-1.5 font-medium">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      <span className="font-mono">{order.customerPhone}</span>
                    </div>
                    <div className="flex items-center text-xs text-slate-500 space-x-1.5 font-medium">
                      <MapPin className="h-3.5 w-3.5 text-purple-600" />
                      <span>{order.customer?.location || "Lamu Waterfront"}</span>
                    </div>
                  </div>

                  <div className="border-t border-slate-50 pt-3 space-y-1">
                    <div className="text-xs font-bold text-slate-700">Items to Deliver:</div>
                    <ul className="text-xs text-slate-500 space-y-1 pl-2">
                      {order.items.map((it, idx) => (
                        <li key={idx} className="flex justify-between">
                          <span>{it.productName}</span>
                          <span className="font-bold text-slate-800 font-mono">{it.quantity} {it.unit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-bold uppercase text-[10px]">Total Value</span>
                    <span className="font-bold text-slate-900 font-mono">{formatCurrency(order.totalAmount)}</span>
                  </div>

                  {isPacked && (
                    <button
                      onClick={() => updateDeliveryStatus(order.id, "OUT_FOR_DELIVERY")}
                      className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-2xl font-bold text-xs flex items-center justify-center space-x-1.5 shadow-md shadow-purple-600/10 transition-all"
                    >
                      <Truck className="h-3.5 w-3.5" />
                      <span>Dispatch / Out for Delivery</span>
                    </button>
                  )}

                  {isInTransit && (
                    <button
                      onClick={() => updateDeliveryStatus(order.id, "DELIVERED")}
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-xs flex items-center justify-center space-x-1.5 shadow-md shadow-emerald-600/10 transition-all"
                    >
                      <CheckCircle className="h-3.5 w-3.5" />
                      <span>Mark Delivered</span>
                    </button>
                  )}

                  {isDelivered && (
                    <div className="text-center py-2 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-2xl">
                      ✓ Delivered {formatDate(order.createdAt)}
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
