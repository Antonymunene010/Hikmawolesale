"use client";

import React, { useState } from "react";
import { formatCurrency } from "@/lib/utils";
import { Search, RotateCcw, X, AlertCircle, CheckCircle, Package } from "lucide-react";

interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  paymentMethod: string;
  totalAmount: number;
  amountPaid: number;
  items: OrderItem[];
}

interface ReturnSelection {
  orderItemId: string;
  productId: string;
  productName: string;
  maxQty: number;
  returnQuantity: number;
  unitPrice: number;
  selected: boolean;
}

interface ReturnProcessorProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: () => void;
}

export const ReturnProcessor: React.FC<ReturnProcessorProps> = ({ isOpen, onClose, onComplete }) => {
  const [step, setStep] = useState<"search" | "select" | "confirm" | "done">("search");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [returnItems, setReturnItems] = useState<ReturnSelection[]>([]);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultMessage, setResultMessage] = useState("");

  if (!isOpen) return null;

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/orders");
      const data = await res.json();
      const orders: Order[] = data.orders || [];

      // Filter by order number or customer name
      const q = searchQuery.toLowerCase();
      const filtered = orders.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.includes(q)
      );

      setSearchResults(filtered);
    } catch {
      setError("Could not search orders.");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOrder = (order: Order) => {
    setSelectedOrder(order);
    setReturnItems(
      order.items.map((item) => ({
        orderItemId: item.id,
        productId: item.productId,
        productName: item.productName,
        maxQty: item.quantity,
        returnQuantity: 0,
        unitPrice: item.unitPrice,
        selected: false,
      }))
    );
    setStep("select");
  };

  const toggleItem = (idx: number) => {
    setReturnItems((prev) =>
      prev.map((item, i) =>
        i === idx
          ? { ...item, selected: !item.selected, returnQuantity: !item.selected ? 1 : 0 }
          : item
      )
    );
  };

  const updateReturnQty = (idx: number, qty: number) => {
    setReturnItems((prev) =>
      prev.map((item, i) =>
        i === idx ? { ...item, returnQuantity: Math.min(Math.max(0, qty), item.maxQty) } : item
      )
    );
  };

  const selectedReturnItems = returnItems.filter((item) => item.selected && item.returnQuantity > 0);
  const totalRefund = selectedReturnItems.reduce((sum, item) => sum + item.unitPrice * item.returnQuantity, 0);

  const handleConfirmReturn = async () => {
    if (!selectedOrder || selectedReturnItems.length === 0) return;
    if (!reason.trim()) {
      setError("Please enter a reason for this return.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload = {
        reason: reason.trim(),
        items: selectedReturnItems.map((item) => ({
          orderItemId: item.orderItemId,
          productId: item.productId,
          returnQuantity: item.returnQuantity,
        })),
      };

      const res = await fetch(`/api/orders/${selectedOrder.id}/return`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to process return");

      setResultMessage(data.message || "Return processed.");
      setStep("done");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setStep("search");
    setSearchQuery("");
    setSearchResults([]);
    setSelectedOrder(null);
    setReturnItems([]);
    setReason("");
    setError(null);
    setResultMessage("");
    if (step === "done") onComplete();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-100 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <RotateCcw className="h-5 w-5 text-amber-600" />
            <span className="font-extrabold text-slate-900 text-sm">Process Return</span>
          </div>
          <button onClick={handleClose} className="text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 text-rose-700 text-xs font-semibold rounded-2xl border border-rose-100 flex items-center space-x-1.5">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Step 1: Search */}
          {step === "search" && (
            <div className="space-y-4">
              <p className="text-xs text-slate-500 font-medium">Search by order number, customer name, or phone.</p>
              <div className="flex space-x-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="e.g. HW-20260725-001 or Ahmed"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                    className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
                <button
                  onClick={handleSearch}
                  disabled={loading}
                  className="px-4 py-2 bg-slate-900 text-white rounded-2xl text-xs font-bold hover:bg-slate-800 disabled:opacity-50 transition-all"
                >
                  {loading ? "..." : "Search"}
                </button>
              </div>

              {searchResults.length > 0 && (
                <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden max-h-[300px] overflow-y-auto">
                  {searchResults.map((order) => (
                    <button
                      key={order.id}
                      onClick={() => handleSelectOrder(order)}
                      className="w-full p-3 text-left hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <div className="font-bold text-xs text-slate-900 font-mono">{order.orderNumber}</div>
                          <div className="text-[11px] text-slate-500">
                            {order.customerName} • {order.customerPhone}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-xs text-emerald-600 font-mono">{formatCurrency(order.totalAmount)}</div>
                          <div className="text-[10px] text-slate-400">{order.items.length} items</div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {searchResults.length === 0 && searchQuery && !loading && (
                <div className="text-center text-xs text-slate-400 py-8">No orders found matching your search.</div>
              )}
            </div>
          )}

          {/* Step 2: Select Items */}
          {step === "select" && selectedOrder && (
            <div className="space-y-4">
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="text-xs font-bold text-slate-700">
                  Order <span className="font-mono text-slate-900">{selectedOrder.orderNumber}</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {selectedOrder.customerName} — {formatCurrency(selectedOrder.totalAmount)}
                </div>
              </div>

              <p className="text-xs text-slate-500 font-medium">Select items to return and set return quantities.</p>

              <div className="space-y-2">
                {returnItems.map((item, idx) => (
                  <div
                    key={item.orderItemId}
                    className={`p-3 rounded-2xl border transition-all ${
                      item.selected ? "border-amber-300 bg-amber-50/50" : "border-slate-100 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <label className="flex items-center space-x-2 cursor-pointer flex-1">
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={() => toggleItem(idx)}
                          className="rounded accent-amber-600"
                        />
                        <div>
                          <div className="text-xs font-bold text-slate-900">{item.productName}</div>
                          <div className="text-[11px] text-slate-400">
                            {formatCurrency(item.unitPrice)} each — ordered {item.maxQty}
                          </div>
                        </div>
                      </label>

                      {item.selected && (
                        <div className="flex items-center space-x-2">
                          <span className="text-[10px] text-slate-400 font-bold">Return:</span>
                          <input
                            type="number"
                            min={1}
                            max={item.maxQty}
                            value={item.returnQuantity}
                            onChange={(e) => updateReturnQty(idx, parseInt(e.target.value) || 0)}
                            className="w-14 text-center text-xs p-1.5 border border-amber-200 rounded-lg font-mono font-bold bg-white focus:outline-none"
                          />
                          <span className="text-[10px] text-slate-400">/ {item.maxQty}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">Return Reason *</label>
                <textarea
                  placeholder="e.g. Damaged goods, wrong item, customer changed mind"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={2}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-2xl font-medium text-slate-900 focus:outline-none resize-none"
                />
              </div>

              {selectedReturnItems.length > 0 && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl space-y-1">
                  <div className="text-xs font-bold text-amber-950">Refund Summary</div>
                  {selectedReturnItems.map((item) => (
                    <div key={item.orderItemId} className="flex justify-between text-[11px] text-amber-800">
                      <span>{item.returnQuantity}× {item.productName}</span>
                      <span className="font-mono font-bold">{formatCurrency(item.unitPrice * item.returnQuantity)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-xs font-extrabold text-amber-950 border-t border-amber-200 pt-1 mt-1">
                    <span>Total Refund:</span>
                    <span className="font-mono">{formatCurrency(totalRefund)}</span>
                  </div>
                  <div className="text-[10px] text-amber-700 flex items-center space-x-1 mt-1">
                    <Package className="h-3 w-3" />
                    <span>Stock will be restored for {selectedReturnItems.length} item(s)</span>
                  </div>
                </div>
              )}

              <div className="flex space-x-3 pt-2">
                <button
                  onClick={() => { setStep("search"); setSelectedOrder(null); }}
                  className="px-4 py-2.5 bg-slate-100 text-slate-700 rounded-2xl text-xs font-bold hover:bg-slate-200"
                >
                  Back
                </button>
                <button
                  onClick={handleConfirmReturn}
                  disabled={loading || selectedReturnItems.length === 0}
                  className={`flex-1 py-2.5 rounded-2xl text-xs font-bold text-white transition-all ${
                    loading || selectedReturnItems.length === 0
                      ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                      : "bg-amber-600 hover:bg-amber-700 shadow-md shadow-amber-600/20"
                  }`}
                >
                  {loading ? "Processing..." : `Process Return (${formatCurrency(totalRefund)})`}
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Done */}
          {step === "done" && (
            <div className="text-center space-y-4 py-6">
              <div className="inline-flex items-center justify-center bg-emerald-50 p-4 rounded-full">
                <CheckCircle className="h-8 w-8 text-emerald-600" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">Return Processed</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">{resultMessage}</p>
              </div>
              <button
                onClick={handleClose}
                className="px-6 py-2.5 bg-slate-900 text-white rounded-2xl text-xs font-bold hover:bg-slate-800"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
