"use client";

import React, { useState, useEffect } from "react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Package, Clock, CheckCircle2, Warehouse, RefreshCw, Printer } from "lucide-react";
import { ThermalReceipt } from "./ThermalReceipt";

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
      <div className="bg-slate-900 text-white p-4 rounded-lg flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="bg-amber-600 p-2 rounded-lg text-white">
            <Warehouse className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold">STORE & WAREHOUSE PICKING QUEUE</h2>
            <p className="text-xs text-slate-300">Lamu Central Warehouse • Real-time Order Dispatch</p>
          </div>
        </div>

        <button
          onClick={fetchStoreOrders}
          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs font-semibold flex items-center space-x-1 border border-slate-700"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>REFRESH QUEUE</span>
        </button>
      </div>

      {/* Queue Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Column 1: Pending Picking */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-red-900 text-white font-bold text-sm flex justify-between items-center">
            <span>1. PENDING PICK ({pendingOrders.length})</span>
            <Clock className="h-4 w-4" />
          </div>

          <div className="p-3 space-y-3 flex-1 max-h-[600px] overflow-y-auto bg-slate-50">
            {pendingOrders.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs font-medium">No pending orders.</div>
            ) : (
              pendingOrders.map((order) => (
                <div
                  key={order.id}
                  onClick={() => {
                    setSelectedOrder(order);
                    setCheckedItems({});
                  }}
                  className={`p-3 bg-white border rounded-md cursor-pointer hover:border-slate-400 transition-all ${
                    selectedOrder?.id === order.id ? "border-slate-900 ring-2 ring-slate-900" : "border-slate-200"
                  }`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="font-mono font-bold text-sm text-slate-900">{order.orderNumber}</span>
                    <span className="text-[10px] bg-red-100 text-red-800 font-bold px-2 py-0.5 rounded">NEW</span>
                  </div>
                  <div className="text-xs font-semibold text-slate-700">{order.customerName}</div>
                  <div className="text-[11px] text-slate-500">{formatDate(order.createdAt)}</div>
                  <div className="mt-2 text-xs font-bold text-slate-900 flex justify-between border-t pt-1">
                    <span>{order.items.length} Items</span>
                    <span>{formatCurrency(order.totalAmount)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 2: In Progress */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-amber-800 text-white font-bold text-sm flex justify-between items-center">
            <span>2. PICKING IN PROGRESS ({processingOrders.length})</span>
            <Package className="h-4 w-4" />
          </div>

          <div className="p-3 space-y-3 flex-1 max-h-[600px] overflow-y-auto bg-slate-50">
            {processingOrders.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs font-medium">No orders being picked.</div>
            ) : (
              processingOrders.map((order) => (
                <div
                  key={order.id}
                  onClick={() => {
                    setSelectedOrder(order);
                    setCheckedItems({});
                  }}
                  className={`p-3 bg-white border rounded-md cursor-pointer hover:border-amber-400 transition-all ${
                    selectedOrder?.id === order.id ? "border-amber-700 ring-2 ring-amber-600" : "border-slate-200"
                  }`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="font-mono font-bold text-sm text-slate-900">{order.orderNumber}</span>
                    <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded">PICKING</span>
                  </div>
                  <div className="text-xs font-semibold text-slate-700">{order.customerName}</div>
                  <div className="text-[11px] text-slate-500">{formatDate(order.createdAt)}</div>
                  <div className="mt-2 text-xs font-bold text-slate-900 flex justify-between border-t pt-1">
                    <span>{order.items.length} Items</span>
                    <span>{formatCurrency(order.totalAmount)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 3: Packed & Ready */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-emerald-800 text-white font-bold text-sm flex justify-between items-center">
            <span>3. PACKED & READY ({packedOrders.length})</span>
            <CheckCircle2 className="h-4 w-4" />
          </div>

          <div className="p-3 space-y-3 flex-1 max-h-[600px] overflow-y-auto bg-slate-50">
            {packedOrders.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs font-medium">No orders awaiting delivery dispatch.</div>
            ) : (
              packedOrders.map((order) => (
                <div
                  key={order.id}
                  onClick={() => {
                    setSelectedOrder(order);
                    setCheckedItems({});
                  }}
                  className={`p-3 bg-white border rounded-md cursor-pointer hover:border-emerald-400 transition-all ${
                    selectedOrder?.id === order.id ? "border-emerald-700 ring-2 ring-emerald-600" : "border-slate-200"
                  }`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="font-mono font-bold text-sm text-slate-900">{order.orderNumber}</span>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">PACKED</span>
                  </div>
                  <div className="text-xs font-semibold text-slate-700">{order.customerName}</div>
                  <div className="text-[11px] text-slate-500">{formatDate(order.createdAt)}</div>
                  <div className="mt-2 text-xs font-bold text-slate-900 flex justify-between border-t pt-1">
                    <span>{order.items.length} Items</span>
                    <span>{formatCurrency(order.totalAmount)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Selected Order Detail Pick Slip */}
      {selectedOrder && (
        <div className="bg-white border border-slate-300 rounded-lg p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-lg text-slate-900">ORDER PICK TICKET #{selectedOrder.orderNumber}</span>
                <span className="text-xs px-2 py-0.5 font-bold uppercase rounded bg-slate-100 text-slate-800 border">
                  {selectedOrder.status}
                </span>
              </div>
              <div className="text-xs text-slate-500">
                Customer: <strong>{selectedOrder.customerName}</strong> ({selectedOrder.customerPhone})
              </div>
            </div>

            <div className="flex space-x-2">
              {selectedOrder.status === "PENDING" && (
                <button
                  onClick={() => updateOrderStatus(selectedOrder.id, "PROCESSING")}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded font-bold text-xs"
                >
                  START PICKING
                </button>
              )}

              {selectedOrder.status === "PROCESSING" && (
                <button
                  onClick={() => updateOrderStatus(selectedOrder.id, "PACKED")}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-xs"
                >
                  MARK PACKED & READY
                </button>
              )}

              <button
                onClick={() => window.print()}
                className="px-3 py-2 bg-slate-900 text-white rounded font-bold text-xs flex items-center space-x-1"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>PRINT PICK TICKET</span>
              </button>
            </div>
          </div>

          {/* Checklist Table */}
          <div className="border rounded overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-white font-bold">
                <tr>
                  <th className="p-3 w-10 text-center">CHECK</th>
                  <th className="p-3">PRODUCT ITEM</th>
                  <th className="p-3">UNIT</th>
                  <th className="p-3 text-center">QUANTITY TO PICK</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {selectedOrder.items.map((item) => {
                  const isChecked = checkedItems[item.id] || false;
                  return (
                    <tr
                      key={item.id}
                      onClick={() => toggleItemCheck(item.id)}
                      className={`cursor-pointer transition-colors ${isChecked ? "bg-emerald-50 text-slate-900" : "hover:bg-slate-50"}`}
                    >
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleItemCheck(item.id)}
                          className="h-4 w-4 accent-emerald-600 cursor-pointer"
                        />
                      </td>
                      <td className="p-3 font-bold text-sm text-slate-900">{item.productName}</td>
                      <td className="p-3 text-slate-600 font-mono">{item.unit}</td>
                      <td className="p-3 text-center font-bold text-base text-slate-900">{item.quantity}</td>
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
