"use client";

import React, { useState, useEffect } from "react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { RotateCcw, Calendar, RefreshCw, PlusCircle, AlertCircle, CheckCircle, Package } from "lucide-react";
import { ReturnProcessor } from "./ReturnProcessor";

interface ReturnItem {
  id: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  refundAmount: number;
  product?: {
    unit: string;
    sku: string;
  };
}

interface ReturnRecord {
  id: string;
  orderId: string;
  reason: string;
  totalRefund: number;
  status: string;
  createdAt: string;
  processedBy: {
    id: string;
    name: string;
    role: string;
  };
  order: {
    id: string;
    orderNumber: string;
    customerName: string;
    customerPhone: string;
    totalAmount: number;
    paymentMethod: string;
    createdBy?: {
      id: string;
      name: string;
    };
  };
  items: ReturnItem[];
}

export const SalesRefundsManagement: React.FC = () => {
  const [returns, setReturns] = useState<ReturnRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<"today" | "week" | "month" | "all">("today");
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);

  useEffect(() => {
    fetchReturns();
  }, [dateRange]);

  const getDateRangeParams = () => {
    const now = new Date();
    let dateFrom = "";
    const dateTo = now.toISOString().split("T")[0];

    if (dateRange === "today") {
      dateFrom = dateTo;
    } else if (dateRange === "week") {
      const weekAgo = new Date(now);
      weekAgo.setDate(weekAgo.getDate() - 7);
      dateFrom = weekAgo.toISOString().split("T")[0];
    } else if (dateRange === "month") {
      const monthAgo = new Date(now);
      monthAgo.setDate(monthAgo.getDate() - 30);
      dateFrom = monthAgo.toISOString().split("T")[0];
    }

    return { dateFrom, dateTo };
  };

  const fetchReturns = async () => {
    setLoading(true);
    try {
      const { dateFrom, dateTo } = getDateRangeParams();
      const params = new URLSearchParams();
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo && dateRange !== "all") params.set("dateTo", dateTo);

      const res = await fetch(`/api/returns?${params.toString()}`);
      const data = await res.json();
      setReturns(data.returns || []);
    } catch (err) {
      console.error("Fetch returns error:", err);
    } finally {
      setLoading(false);
    }
  };

  const totalRefundAmount = returns.reduce((sum, r) => sum + r.totalRefund, 0);
  const totalReturnedItemsCount = returns.reduce(
    (sum, r) => sum + r.items.reduce((iSum, i) => iSum + i.quantity, 0),
    0
  );

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-6">
      {/* Header Banner */}
      <div className="card p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fadeIn">
        <div className="flex items-center space-x-3.5">
          <div className="gradient-primary text-white p-3 rounded-2xl shadow-sm glow-primary">
            <RotateCcw className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-zinc-900 tracking-tight">Sales Refunds & Item Returns</h1>
            <p className="text-xs text-zinc-400 font-medium">Audit Customer Returns, Stock Restocking & Cashier Adjustments</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setIsReturnModalOpen(true)}
            className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold flex items-center space-x-2 transition-all shadow-sm"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Process New Return</span>
          </button>

          <button
            onClick={fetchReturns}
            className="px-3.5 py-2.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="card p-5 space-y-1.5 animate-fadeIn delay-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Total Refunded Value</span>
            <RotateCcw className="h-4 w-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black font-mono text-zinc-900">{formatCurrency(totalRefundAmount)}</div>
          <div className="text-xs text-zinc-400 font-medium">Refunded to customers ({dateRange})</div>
        </div>

        <div className="card p-5 space-y-1.5 animate-fadeIn delay-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Return Transactions</span>
            <CheckCircle className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black font-mono text-zinc-900">{returns.length}</div>
          <div className="text-xs text-zinc-400 font-medium">Processed return slips</div>
        </div>

        <div className="card p-5 space-y-1.5 animate-fadeIn delay-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Items Returned</span>
            <Package className="h-4 w-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black font-mono text-zinc-900">{totalReturnedItemsCount}</div>
          <div className="text-xs text-zinc-400 font-medium">Units accounted in returns</div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="card p-4 flex flex-wrap gap-3 items-center justify-between animate-fadeIn">
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1.5 text-xs font-semibold text-zinc-600">
            <Calendar className="h-3.5 w-3.5 text-zinc-400" />
            <span>Time Period:</span>
          </div>
          <div className="flex bg-zinc-100 p-1 rounded-xl">
            {(["today", "week", "month", "all"] as const).map((range) => (
              <button
                key={range}
                onClick={() => setDateRange(range)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  dateRange === range
                    ? "gradient-primary text-white shadow-xs"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {range === "today" ? "Today" : range === "week" ? "7 Days" : range === "month" ? "30 Days" : "All Time"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Returns Audit Table */}
      <div className="card overflow-hidden animate-fadeIn">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[850px] table-clean">
            <thead className="bg-zinc-50 text-zinc-500 font-semibold uppercase text-[10px] whitespace-nowrap border-b border-zinc-100">
              <tr>
                <th className="p-4">Date & Time</th>
                <th className="p-4">Order #</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Returned Items</th>
                <th className="p-4 text-right">Total Refund</th>
                <th className="p-4">Processed By</th>
                <th className="p-4">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-50 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-zinc-400">Loading sales returns audit log...</td>
                </tr>
              ) : returns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-zinc-400">No sales returns recorded for this period.</td>
                </tr>
              ) : (
                returns.map((record) => {
                  const isDiffCashier = record.order.createdBy?.id !== record.processedBy.id;
                  return (
                    <tr key={record.id} className="hover:bg-zinc-50/80 transition-colors">
                      <td className="p-4 text-zinc-500 whitespace-nowrap">{formatDate(record.createdAt)}</td>
                      <td className="p-4 font-mono font-bold text-zinc-900 whitespace-nowrap">
                        {record.order.orderNumber}
                      </td>
                      <td className="p-4">
                        <div className="font-semibold text-zinc-900">{record.order.customerName}</div>
                        <div className="text-[11px] text-zinc-400 font-mono">{record.order.customerPhone}</div>
                      </td>
                      <td className="p-4 space-y-1">
                        {record.items.map((item) => (
                          <div key={item.id} className="text-xs flex items-center space-x-1.5 text-zinc-800">
                            <span className="font-mono font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded text-[11px]">
                              {item.quantity}×
                            </span>
                            <span>{item.productName}</span>
                            <span className="text-zinc-400 text-[11px]">({formatCurrency(item.refundAmount)})</span>
                          </div>
                        ))}
                      </td>
                      <td className="p-4 text-right font-mono font-bold text-amber-600 whitespace-nowrap">
                        {formatCurrency(record.totalRefund)}
                      </td>
                      <td className="p-4 space-y-0.5 whitespace-nowrap">
                        <div className="font-semibold text-zinc-900">{record.processedBy.name}</div>
                        {isDiffCashier && record.order.createdBy && (
                          <div className="text-[10px] text-red-500 font-medium flex items-center space-x-1">
                            <AlertCircle className="h-3 w-3 shrink-0" />
                            <span>Orig: {record.order.createdBy.name}</span>
                          </div>
                        )}
                      </td>
                      <td className="p-4 text-xs text-zinc-600 max-w-[200px] truncate">{record.reason}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Return Processor Modal */}
      <ReturnProcessor
        isOpen={isReturnModalOpen}
        onClose={() => {
          setIsReturnModalOpen(false);
          fetchReturns();
        }}
        onComplete={() => {
          setIsReturnModalOpen(false);
          fetchReturns();
        }}
      />
    </div>
  );
};
