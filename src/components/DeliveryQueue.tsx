"use client";

import React, { useState, useEffect } from "react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Truck, MapPin, Phone, CheckCircle, Clock, UserCheck } from "lucide-react";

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
      <div className="bg-slate-900 text-white p-4 rounded-lg flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="bg-purple-600 p-2 rounded-lg text-white">
            <Truck className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold">DELIVERY DISPATCH & TRACKING</h2>
            <p className="text-xs text-slate-300">Lamu Town & Surrounding Islands Delivery Operations</p>
          </div>
        </div>
      </div>

      {/* Delivery Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full py-12 text-center text-slate-500 font-medium">Loading deliveries...</div>
        ) : orders.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-400 font-medium bg-white rounded-lg border p-6">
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
                className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 flex flex-col justify-between shadow-sm"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between border-b pb-2">
                    <span className="font-mono font-bold text-sm text-slate-900">{order.orderNumber}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                        isDelivered
                          ? "bg-emerald-100 text-emerald-800"
                          : isInTransit
                          ? "bg-purple-100 text-purple-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>

                  <div>
                    <div className="font-bold text-slate-900 text-sm">{order.customerName}</div>
                    <div className="flex items-center text-xs text-slate-600 space-x-1 mt-0.5">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      <span className="font-mono">{order.customerPhone}</span>
                    </div>
                    <div className="flex items-center text-xs text-slate-600 space-x-1 mt-0.5">
                      <MapPin className="h-3.5 w-3.5 text-purple-600" />
                      <span>{order.customer?.location || "Lamu Waterfront"}</span>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-2">
                    <div className="text-xs font-bold text-slate-700 mb-1">ITEMS TO DELIVER ({order.items.length}):</div>
                    <ul className="text-xs text-slate-600 space-y-0.5 pl-2 list-disc">
                      {order.items.map((it, idx) => (
                        <li key={idx}>
                          {it.productName} — <strong>{it.quantity} {it.unit}</strong>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-medium">TOTAL VALUE:</span>
                    <span className="font-bold text-slate-900">{formatCurrency(order.totalAmount)}</span>
                  </div>

                  {isPacked && (
                    <button
                      onClick={() => updateDeliveryStatus(order.id, "OUT_FOR_DELIVERY")}
                      className="w-full py-2 bg-purple-600 hover:bg-purple-700 text-white rounded font-bold text-xs flex items-center justify-center space-x-1"
                    >
                      <Truck className="h-3.5 w-3.5" />
                      <span>DISPATCH / OUT FOR DELIVERY</span>
                    </button>
                  )}

                  {isInTransit && (
                    <button
                      onClick={() => updateDeliveryStatus(order.id, "DELIVERED")}
                      className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-xs flex items-center justify-center space-x-1"
                    >
                      <CheckCircle className="h-3.5 w-3.5" />
                      <span>MARK DELIVERED</span>
                    </button>
                  )}

                  {isDelivered && (
                    <div className="text-center py-1 bg-emerald-50 text-emerald-800 text-xs font-bold rounded">
                      ✓ DELIVERED ON {formatDate(order.createdAt)}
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
