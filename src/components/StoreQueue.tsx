"use client";

import React, { useState, useEffect } from "react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Package, Clock, CheckCircle2, Warehouse, RefreshCw, Printer } from "lucide-react";

interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  status: "PENDING" | "PROCESSING" | "PACKED" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";
  paymentStatus: string;
  paymentMethod: string;
  orderType: string;
  totalAmount: number;
  createdAt: string;
  items: Array<{
    id: string;
    productName: string;
    unit: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }>;
}

export const StoreQueue: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetchStoreOrders();
  }, []);

  const fetchStoreOrders = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/orders");
      const data = await res.json();
      setOrders(data.orders || []);
    } catch (err) {
      console.error("Fetch store queue error:", err);
    } finally {
      setLoading(false);
    }
  };

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        fetchStoreOrders();
        if (selectedOrder && selectedOrder.id === orderId) {
          setSelectedOrder((prev) => (prev ? { ...prev, status: newStatus as any } : null));
        }
      }
    } catch (err) {
      console.error("Update status error:", err);
    }
  };

  const pendingOrders = orders.filter((o) => o.status === "PENDING");
  const processingOrders = orders.filter((o) => o.status === "PROCESSING");
  const packedOrders = orders.filter((o) => o.status === "PACKED");

  const toggleItemCheck = (itemId: string) => {
    setCheckedItems((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  const columns = [
    { title: "Pending Pick", orders: pendingOrders, icon: Clock, dotClass: "badge-dot-rose", statusLabel: "New", statusClass: "text-red-600 bg-red-50" },
    { title: "In Progress", orders: processingOrders, icon: Package, dotClass: "badge-dot-amber", statusLabel: "Picking", statusClass: "text-amber-600 bg-amber-50" },
    { title: "Packed & Ready", orders: packedOrders, icon: CheckCircle2, dotClass: "badge-dot-emerald", statusLabel: "Packed", statusClass: "text-emerald-600 bg-emerald-50" },
  ];

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-6">
      {/* Top Banner */}
      <div className="card p-5 flex items-center justify-between animate-fadeIn">
        <div className="flex items-center space-x-3.5">
          <div className="gradient-primary text-white p-3 rounded-xl shadow-sm">
            <Warehouse className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-zinc-900">Store & Warehouse Pick Queue</h2>
            <p className="text-xs text-zinc-400 font-medium">Lamu Central Warehouse</p>
          </div>
        </div>

        <button
          onClick={fetchStoreOrders}
          className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Queue Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {columns.map((col, colIdx) => {
          const ColIcon = col.icon;
          return (
            <div key={col.title} className={`card overflow-hidden flex flex-col animate-fadeIn delay-${colIdx + 1}`}>
              <div className="px-5 py-4 flex justify-between items-center">
                <div className="flex items-center space-x-2">
                  <span className={`text-xs font-bold badge-dot ${col.dotClass}`}>{col.title}</span>
                  <span className="text-xs font-semibold bg-zinc-100 text-zinc-600 px-2 py-0.5 rounded-full">{col.orders.length}</span>
                </div>
                <ColIcon className="h-4 w-4 text-zinc-400" />
              </div>

              <div className="p-3 space-y-2.5 flex-1 max-h-[550px] overflow-y-auto">
                {col.orders.length === 0 ? (
                  <div className="text-center py-10 text-zinc-400 text-xs font-medium">No orders.</div>
                ) : (
                  col.orders.map((order) => (
                    <div
                      key={order.id}
                      onClick={() => {
                        setSelectedOrder(order);
                        setCheckedItems({});
                      }}
                      className={`p-4 rounded-xl cursor-pointer transition-all card-interactive ${
                        selectedOrder?.id === order.id
                          ? "outline-emerald-500 shadow-lg"
                          : ""
                      }`}
                      style={{ boxShadow: selectedOrder?.id === order.id ? undefined : "0 1px 4px rgba(0,0,0,0.05)" }}
                    >
                      <div className="flex justify-between items-start mb-1.5">
                        <span className="font-mono font-bold text-xs text-zinc-900">{order.orderNumber}</span>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${col.statusClass}`}>
                          {col.statusLabel}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-zinc-800">{order.customerName}</div>
                      <div className="text-[11px] text-zinc-400">{formatDate(order.createdAt)}</div>
                      <div className="mt-2 text-xs font-semibold text-zinc-900 flex justify-between pt-2 border-t border-zinc-100/80">
                        <span>{order.items.length} Items</span>
                        <span className="font-mono">{formatCurrency(order.totalAmount)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Order Detail Pick Slip */}
      {selectedOrder && (
        <div className="card p-6 space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between pb-4 border-b border-zinc-100">
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-base text-zinc-900">Pick Ticket #{selectedOrder.orderNumber}</span>
                <span className="text-[10px] px-2.5 py-0.5 font-semibold uppercase rounded-full bg-zinc-100 text-zinc-600">
                  {selectedOrder.status}
                </span>
              </div>
              <div className="text-xs text-zinc-500 font-medium mt-0.5">
                Customer: <strong className="text-zinc-800">{selectedOrder.customerName}</strong> ({selectedOrder.customerPhone})
              </div>
            </div>

            <div className="flex space-x-2">
              {selectedOrder.status === "PENDING" && (
                <button
                  onClick={() => updateOrderStatus(selectedOrder.id, "PROCESSING")}
                  className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-semibold text-xs shadow-md transition-all"
                >
                  Start Picking
                </button>
              )}

              {selectedOrder.status === "PROCESSING" && (
                <button
                  onClick={() => updateOrderStatus(selectedOrder.id, "PACKED")}
                  className="px-4 py-2.5 gradient-primary text-white rounded-xl font-semibold text-xs shadow-md glow-primary transition-all"
                >
                  Mark Packed & Ready
                </button>
              )}

              <button
                onClick={() => window.print()}
                className="px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl font-semibold text-xs flex items-center space-x-1.5 transition-all shadow-md"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print Pick Ticket</span>
              </button>
            </div>
          </div>

          {/* Checklist Table */}
          <div className="rounded-xl overflow-hidden" style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
            <table className="w-full text-left text-xs table-clean">
              <thead className="bg-zinc-50 text-zinc-600 font-semibold">
                <tr>
                  <th className="p-3.5 w-12 text-center">Done</th>
                  <th className="p-3.5">Product</th>
                  <th className="p-3.5">Unit</th>
                  <th className="p-3.5 text-center">Qty to Pick</th>
                </tr>
              </thead>
              <tbody>
                {selectedOrder.items.map((item) => {
                  const isChecked = checkedItems[item.id] || false;
                  return (
                    <tr
                      key={item.id}
                      onClick={() => toggleItemCheck(item.id)}
                      className={`cursor-pointer transition-colors ${isChecked ? "bg-emerald-50/60" : ""}`}
                    >
                      <td className="p-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleItemCheck(item.id)}
                          className="h-4 w-4 accent-emerald-600 rounded cursor-pointer"
                        />
                      </td>
                      <td className="p-3.5 font-semibold text-xs text-zinc-900">{item.productName}</td>
                      <td className="p-3.5 text-zinc-500 font-mono">{item.unit}</td>
                      <td className="p-3.5 text-center font-bold text-sm text-zinc-900 font-mono">{item.quantity}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
