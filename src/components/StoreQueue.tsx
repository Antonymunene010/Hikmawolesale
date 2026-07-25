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

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-5 rounded-3xl border border-slate-100 soft-shadow flex items-center justify-between">
        <div className="flex items-center space-x-3.5">
          <div className="bg-slate-900 text-emerald-400 p-3 rounded-2xl shadow-sm">
            <Warehouse className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Store & Warehouse Pick Queue</h2>
            <p className="text-xs text-slate-400 font-medium">Lamu Central Warehouse • Real-Time Dispatch</p>
          </div>
        </div>

        <button
          onClick={fetchStoreOrders}
          className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-2xl text-xs font-bold flex items-center space-x-1.5 border border-slate-100 transition-colors"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Queue</span>
        </button>
      </div>

      {/* Queue Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Column 1: Pending */}
        <div className="bg-white border border-slate-100 rounded-3xl soft-shadow overflow-hidden flex flex-col">
          <div className="px-5 py-4 bg-slate-50/80 border-b border-slate-100 font-extrabold text-xs text-rose-700 flex justify-between items-center">
            <span>1. Pending Pick ({pendingOrders.length})</span>
            <Clock className="h-4 w-4" />
          </div>

          <div className="p-3 space-y-3 flex-1 max-h-[550px] overflow-y-auto bg-slate-50/30">
            {pendingOrders.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-xs font-medium">No pending orders.</div>
            ) : (
              pendingOrders.map((order) => (
                <div
                  key={order.id}
                  onClick={() => {
                    setSelectedOrder(order);
                    setCheckedItems({});
                  }}
                  className={`p-4 bg-white border rounded-2xl cursor-pointer transition-all ${
                    selectedOrder?.id === order.id
                      ? "border-slate-900 shadow-md shadow-slate-900/5 ring-1 ring-slate-900"
                      : "border-slate-100 hover:border-slate-200"
                  }`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="font-mono font-bold text-xs text-slate-900">{order.orderNumber}</span>
                    <span className="text-[10px] bg-rose-50 text-rose-700 font-bold px-2 py-0.5 rounded-full">New</span>
                  </div>
                  <div className="text-xs font-bold text-slate-800">{order.customerName}</div>
                  <div className="text-[11px] text-slate-400">{formatDate(order.createdAt)}</div>
                  <div className="mt-2 text-xs font-bold text-slate-900 flex justify-between border-t border-slate-50 pt-2">
                    <span>{order.items.length} Items</span>
                    <span className="font-mono">{formatCurrency(order.totalAmount)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 2: In Progress */}
        <div className="bg-white border border-slate-100 rounded-3xl soft-shadow overflow-hidden flex flex-col">
          <div className="px-5 py-4 bg-slate-50/80 border-b border-slate-100 font-extrabold text-xs text-amber-700 flex justify-between items-center">
            <span>2. In Progress ({processingOrders.length})</span>
            <Package className="h-4 w-4" />
          </div>

          <div className="p-3 space-y-3 flex-1 max-h-[550px] overflow-y-auto bg-slate-50/30">
            {processingOrders.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-xs font-medium">No orders being picked.</div>
            ) : (
              processingOrders.map((order) => (
                <div
                  key={order.id}
                  onClick={() => {
                    setSelectedOrder(order);
                    setCheckedItems({});
                  }}
                  className={`p-4 bg-white border rounded-2xl cursor-pointer transition-all ${
                    selectedOrder?.id === order.id
                      ? "border-amber-600 shadow-md shadow-amber-600/5 ring-1 ring-amber-600"
                      : "border-slate-100 hover:border-slate-200"
                  }`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="font-mono font-bold text-xs text-slate-900">{order.orderNumber}</span>
                    <span className="text-[10px] bg-amber-50 text-amber-700 font-bold px-2 py-0.5 rounded-full">Picking</span>
                  </div>
                  <div className="text-xs font-bold text-slate-800">{order.customerName}</div>
                  <div className="text-[11px] text-slate-400">{formatDate(order.createdAt)}</div>
                  <div className="mt-2 text-xs font-bold text-slate-900 flex justify-between border-t border-slate-50 pt-2">
                    <span>{order.items.length} Items</span>
                    <span className="font-mono">{formatCurrency(order.totalAmount)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 3: Packed */}
        <div className="bg-white border border-slate-100 rounded-3xl soft-shadow overflow-hidden flex flex-col">
          <div className="px-5 py-4 bg-slate-50/80 border-b border-slate-100 font-extrabold text-xs text-emerald-700 flex justify-between items-center">
            <span>3. Packed & Ready ({packedOrders.length})</span>
            <CheckCircle2 className="h-4 w-4" />
          </div>

          <div className="p-3 space-y-3 flex-1 max-h-[550px] overflow-y-auto bg-slate-50/30">
            {packedOrders.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-xs font-medium">No orders ready for delivery.</div>
            ) : (
              packedOrders.map((order) => (
                <div
                  key={order.id}
                  onClick={() => {
                    setSelectedOrder(order);
                    setCheckedItems({});
                  }}
                  className={`p-4 bg-white border rounded-2xl cursor-pointer transition-all ${
                    selectedOrder?.id === order.id
                      ? "border-emerald-600 shadow-md shadow-emerald-600/5 ring-1 ring-emerald-600"
                      : "border-slate-100 hover:border-slate-200"
                  }`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="font-mono font-bold text-xs text-slate-900">{order.orderNumber}</span>
                    <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded-full">Packed</span>
                  </div>
                  <div className="text-xs font-bold text-slate-800">{order.customerName}</div>
                  <div className="text-[11px] text-slate-400">{formatDate(order.createdAt)}</div>
                  <div className="mt-2 text-xs font-bold text-slate-900 flex justify-between border-t border-slate-50 pt-2">
                    <span>{order.items.length} Items</span>
                    <span className="font-mono">{formatCurrency(order.totalAmount)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Selected Order Detail Pick Slip */}
      {selectedOrder && (
        <div className="bg-white border border-slate-100 rounded-3xl p-6 space-y-4 soft-shadow">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-base text-slate-900">Pick Ticket #{selectedOrder.orderNumber}</span>
                <span className="text-[10px] px-2.5 py-0.5 font-bold uppercase rounded-full bg-slate-100 text-slate-700">
                  {selectedOrder.status}
                </span>
              </div>
              <div className="text-xs text-slate-500 font-medium mt-0.5">
                Customer: <strong className="text-slate-900">{selectedOrder.customerName}</strong> ({selectedOrder.customerPhone})
              </div>
            </div>

            <div className="flex space-x-2">
              {selectedOrder.status === "PENDING" && (
                <button
                  onClick={() => updateOrderStatus(selectedOrder.id, "PROCESSING")}
                  className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl font-bold text-xs shadow-md shadow-amber-600/10 transition-all"
                >
                  Start Picking
                </button>
              )}

              {selectedOrder.status === "PROCESSING" && (
                <button
                  onClick={() => updateOrderStatus(selectedOrder.id, "PACKED")}
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-xs shadow-md shadow-emerald-600/10 transition-all"
                >
                  Mark Packed & Ready
                </button>
              )}

              <button
                onClick={() => window.print()}
                className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-bold text-xs flex items-center space-x-1.5 transition-all shadow-md"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print Pick Ticket</span>
              </button>
            </div>
          </div>

          {/* Checklist Table */}
          <div className="border border-slate-100 rounded-2xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-100">
                <tr>
                  <th className="p-3.5 w-12 text-center">Done</th>
                  <th className="p-3.5">Product</th>
                  <th className="p-3.5">Unit</th>
                  <th className="p-3.5 text-center">Qty to Pick</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {selectedOrder.items.map((item) => {
                  const isChecked = checkedItems[item.id] || false;
                  return (
                    <tr
                      key={item.id}
                      onClick={() => toggleItemCheck(item.id)}
                      className={`cursor-pointer transition-colors ${isChecked ? "bg-emerald-50/60" : "hover:bg-slate-50/50"}`}
                    >
                      <td className="p-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleItemCheck(item.id)}
                          className="h-4 w-4 accent-emerald-600 rounded cursor-pointer"
                        />
                      </td>
                      <td className="p-3.5 font-bold text-xs text-slate-900">{item.productName}</td>
                      <td className="p-3.5 text-slate-500 font-mono">{item.unit}</td>
                      <td className="p-3.5 text-center font-bold text-sm text-slate-900 font-mono">{item.quantity}</td>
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
