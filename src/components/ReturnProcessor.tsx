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
  onComplete?: () => void;
}

export const ReturnProcessor: React.FC<ReturnProcessorProps> = ({ isOpen, onClose, onComplete }) => {
  const [step, setStep] = useState<"search" | "select" | "confirm" | "done">("search");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [returnItems, setReturnItems] = useState<ReturnSelection[]>([]);
  const [reason, setReason] = useState("");
  const [restockItems, setRestockItems] = useState(true);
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
        restockItems,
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
    if (step === "done" && onComplete) onComplete();
    onClose();
  };

  // Step indicator
  const steps = ["Search", "Select Items", "Done"];
  const currentStepIdx = step === "search" ? 0 : step === "select" ? 1 : 2;

  return (
    <div className="fixed inset-0 overlay-glass flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="card max-w-lg w-full max-h-[90vh] flex flex-col animate-slideUp">
        {/* Header */}
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-amber-50 rounded-lg">
              <RotateCcw className="h-4 w-4 text-amber-600" />
            </div>
            <span className="font-bold text-zinc-900 text-sm">Process Return</span>
          </div>
          <button onClick={handleClose} className="text-zinc-400 hover:text-zinc-600 p-1.5 rounded-lg hover:bg-zinc-100 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="px-6 pb-4 flex space-x-2">
          {steps.map((s, i) => (
            <div key={s} className="flex items-center space-x-2 flex-1">
              <div className={`h-1.5 rounded-full flex-1 transition-all ${i <= currentStepIdx ? "gradient-primary" : "bg-zinc-100"}`} />
            </div>
          ))}
        </div>

        {/* Body */}
        <div className="px-6 pb-6 overflow-y-auto flex-1 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 text-red-600 text-xs font-medium rounded-xl flex items-center space-x-1.5 animate-fadeIn">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Step 1: Search */}
          {step === "search" && (
            <div className="space-y-4">
              <p className="text-xs text-zinc-500 font-medium">Search by order number, customer name, or phone.</p>
              <div className="flex space-x-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                  <input
                    type="text"
                    placeholder="e.g. HW-20260725-001 or Ahmed"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                    className="w-full pl-9 pr-4 py-2.5 input-clean text-xs font-medium text-zinc-900 placeholder:text-zinc-400"
                  />
                </div>
                <button
                  onClick={handleSearch}
                  disabled={loading}
                  className="px-4 py-2 bg-zinc-900 text-white rounded-xl text-xs font-semibold hover:bg-zinc-800 disabled:opacity-50 transition-all"
                >
                  {loading ? "..." : "Search"}
                </button>
              </div>

              {searchResults.length > 0 && (
                <div className="rounded-xl overflow-hidden max-h-[300px] overflow-y-auto" style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}>
                  {searchResults.map((order) => (
                    <button
                      key={order.id}
                      onClick={() => handleSelectOrder(order)}
                      className="w-full p-3.5 text-left hover:bg-zinc-50 transition-colors border-b border-zinc-50 last:border-0"
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <div className="font-semibold text-xs text-zinc-900 font-mono">{order.orderNumber}</div>
                          <div className="text-[11px] text-zinc-500">
                            {order.customerName} · {order.customerPhone}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold text-xs text-emerald-600 font-mono">{formatCurrency(order.totalAmount)}</div>
                          <div className="text-[10px] text-zinc-400">{order.items.length} items</div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {searchResults.length === 0 && searchQuery && !loading && (
                <div className="text-center text-xs text-zinc-400 py-8">No orders found matching your search.</div>
              )}
            </div>
          )}

          {/* Step 2: Select Items */}
          {step === "select" && selectedOrder && (
            <div className="space-y-4">
              <div className="p-3.5 bg-zinc-50 rounded-xl">
                <div className="text-xs font-semibold text-zinc-700">
                  Order <span className="font-mono text-zinc-900">{selectedOrder.orderNumber}</span>
                </div>
                <div className="text-[11px] text-zinc-500 mt-0.5">
                  {selectedOrder.customerName} — {formatCurrency(selectedOrder.totalAmount)}
                </div>
              </div>

              <p className="text-xs text-zinc-500 font-medium">Select items to return and set return quantities.</p>

              <div className="space-y-2">
                {returnItems.map((item, idx) => (
                  <div
                    key={item.orderItemId}
                    className={`p-3.5 rounded-xl transition-all ${
                      item.selected ? "bg-amber-50/60" : "bg-zinc-50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <label className="flex items-center space-x-2.5 cursor-pointer flex-1">
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={() => toggleItem(idx)}
                          className="rounded accent-amber-600"
                        />
                        <div>
                          <div className="text-xs font-semibold text-zinc-900">{item.productName}</div>
                          <div className="text-[11px] text-zinc-400">
                            {formatCurrency(item.unitPrice)} each — ordered {item.maxQty}
                          </div>
                        </div>
                      </label>

                      {item.selected && (
                        <div className="flex items-center space-x-2">
                          <span className="text-[10px] text-zinc-400 font-semibold">Return:</span>
                          <input
                            type="number"
                            min={1}
                            max={item.maxQty}
                            value={item.returnQuantity}
                            onChange={(e) => updateReturnQty(idx, parseInt(e.target.value) || 0)}
                            className="w-14 text-center text-xs p-1.5 rounded-lg font-mono font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-amber-300"
                          />
                          <span className="text-[10px] text-zinc-400">/ {item.maxQty}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-600 block">Return Reason *</label>
                <textarea
                  placeholder="e.g. Damaged goods, wrong item, customer changed mind"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={2}
                  className="w-full text-xs p-2.5 input-clean font-medium text-zinc-900 resize-none"
                />
              </div>

              {/* Restock Inventory Option Checkbox */}
              <label className="flex items-center space-x-3 p-3 bg-zinc-50 hover:bg-zinc-100/80 rounded-xl cursor-pointer transition-colors border border-zinc-200/80">
                <input
                  type="checkbox"
                  checked={restockItems}
                  onChange={(e) => setRestockItems(e.target.checked)}
                  className="h-4 w-4 accent-amber-600 rounded cursor-pointer shrink-0"
                />
                <div>
                  <span className="text-xs font-bold text-zinc-900 block">Restock returned items back to inventory</span>
                  <span className="text-[10px] text-zinc-500 font-medium block">
                    {restockItems
                      ? "Items will be added back to stock count"
                      : "Unchecked: Items are damaged/broken and will be written off (not restocked)"}
                  </span>
                </div>
              </label>

              {selectedReturnItems.length > 0 && (
                <div className="p-3.5 bg-amber-50 rounded-xl space-y-1.5 animate-fadeIn">
                  <div className="text-xs font-bold text-amber-900">Refund Summary</div>
                  {selectedReturnItems.map((item) => (
                    <div key={item.orderItemId} className="flex justify-between text-[11px] text-amber-800">
                      <span>{item.returnQuantity}× {item.productName}</span>
                      <span className="font-mono font-semibold">{formatCurrency(item.unitPrice * item.returnQuantity)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-xs font-bold text-amber-900 border-t border-amber-200 pt-1.5 mt-1">
                    <span>Total Refund:</span>
                    <span className="font-mono">{formatCurrency(totalRefund)}</span>
                  </div>
                  <div className="text-[10px] text-amber-600 flex items-center space-x-1 mt-1">
                    <Package className="h-3 w-3" />
                    <span>
                      {restockItems
                        ? `Stock will be restored for ${selectedReturnItems.length} item(s)`
                        : `Items will NOT be added to stock (Damaged Write-off)`}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex space-x-3 pt-2">
                <button
                  onClick={() => { setStep("search"); setSelectedOrder(null); }}
                  className="px-4 py-2.5 bg-zinc-100 text-zinc-700 rounded-xl text-xs font-semibold hover:bg-zinc-200 transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={handleConfirmReturn}
                  disabled={loading || selectedReturnItems.length === 0}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-semibold text-white transition-all ${
                    loading || selectedReturnItems.length === 0
                      ? "bg-zinc-200 text-zinc-400 cursor-not-allowed"
                      : "bg-amber-500 hover:bg-amber-600 shadow-md active:scale-[0.98]"
                  }`}
                >
                  {loading ? "Processing..." : `Process Return (${formatCurrency(totalRefund)})`}
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Done */}
          {step === "done" && (
            <div className="text-center space-y-4 py-8 animate-fadeIn">
              <div className="inline-flex items-center justify-center bg-emerald-50 p-4 rounded-full">
                <CheckCircle className="h-8 w-8 text-emerald-600" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-zinc-900">Return Processed</h3>
                <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">{resultMessage}</p>
              </div>
              <button
                onClick={handleClose}
                className="px-6 py-2.5 bg-zinc-900 text-white rounded-xl text-xs font-semibold hover:bg-zinc-800 transition-colors"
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
