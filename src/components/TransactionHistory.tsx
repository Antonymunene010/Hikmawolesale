"use client";

import React, { useState, useEffect } from "react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Receipt, Calendar, Filter, TrendingUp, DollarSign, Smartphone, CreditCard, ChevronDown, ChevronUp, RefreshCw } from "lucide-react";

interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  orderType: string;
  totalAmount: number;
  amountPaid: number;
  createdAt: string;
  createdBy: { id: string; name: string; role: string };
  items: Array<{
    productName: string;
    unit: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }>;
}

interface TransactionHistoryProps {
  userId?: string;
  userRole?: string;
}

export const TransactionHistory: React.FC<TransactionHistoryProps> = ({ userId, userRole }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  // Filters
  const [dateRange, setDateRange] = useState<"today" | "week" | "month" | "all">("today");
  const [filterPaymentMethod, setFilterPaymentMethod] = useState<string>("ALL");
  const [filterStatus, setFilterStatus] = useState<string>("ALL");

  useEffect(() => {
    fetchOrders();
  }, [dateRange, filterPaymentMethod, filterStatus]);

  const getDateParams = () => {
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

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();

      if (dateRange !== "all") {
        const { dateFrom, dateTo } = getDateParams();
        if (dateFrom) params.set("dateFrom", dateFrom);
        if (dateTo) params.set("dateTo", dateTo);
      }

      // Counter staff only see their own orders
      if (userRole === "COUNTER" && userId) {
        params.set("createdById", userId);
      }

      if (filterPaymentMethod !== "ALL") {
        params.set("paymentStatus", filterPaymentMethod === "PAID" ? "PAID" : filterPaymentMethod === "CREDIT" ? "CREDIT" : "");
      }

      if (filterStatus !== "ALL") {
        params.set("status", filterStatus);
      }

      const res = await fetch(`/api/orders?${params.toString()}`);
      const data = await res.json();
      setOrders(data.orders || []);
    } catch (err) {
      console.error("Fetch transactions error:", err);
    } finally {
      setLoading(false);
    }
  };

  // Daily summary calculations
  const todayStr = new Date().toISOString().split("T")[0];
  const todayOrders = orders.filter((o) => o.createdAt.startsWith(todayStr));
  const todayRevenue = todayOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const todayCash = todayOrders.filter((o) => o.paymentMethod === "CASH").reduce((sum, o) => sum + o.totalAmount, 0);
  const todayMpesa = todayOrders.filter((o) => o.paymentMethod === "MPESA").reduce((sum, o) => sum + o.totalAmount, 0);
  const todayCredit = todayOrders
    .filter((o) => o.paymentMethod === "CREDIT" || o.paymentMethod === "SPLIT")
    .reduce((sum, o) => sum + Math.max(0, o.totalAmount - o.amountPaid), 0);
  const todaySplitCash = todayOrders
    .filter((o) => o.paymentMethod === "SPLIT")
    .reduce((sum, o) => sum + o.amountPaid, 0);

  const statusColor = (status: string) => {
    switch (status) {
      case "DELIVERED": return "bg-emerald-50 text-emerald-700";
      case "PENDING": return "bg-rose-50 text-rose-700";
      case "PROCESSING": return "bg-amber-50 text-amber-700";
      case "PACKED": return "bg-blue-50 text-blue-700";
      case "CANCELLED": return "bg-slate-100 text-slate-500";
      default: return "bg-slate-100 text-slate-600";
    }
  };

  const paymentColor = (method: string) => {
    switch (method) {
      case "CASH": return "bg-emerald-50 text-emerald-700";
      case "MPESA": return "bg-purple-50 text-purple-700";
      case "CREDIT": return "bg-amber-50 text-amber-700";
      case "SPLIT": return "bg-blue-50 text-blue-700";
      default: return "bg-slate-100 text-slate-600";
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-3xl border border-slate-100 soft-shadow flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="bg-slate-900 text-emerald-400 p-3 rounded-2xl shadow-sm">
            <Receipt className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Transaction History</h2>
            <p className="text-xs text-slate-400 font-medium">
              {userRole === "COUNTER" ? "Your Sales Activity" : "All Staff Sales & Orders"}
            </p>
          </div>
        </div>

        <button
          onClick={fetchOrders}
          className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-2xl text-xs font-bold flex items-center space-x-1.5 border border-slate-100 transition-colors"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Daily Revenue Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-3xl border border-slate-100 soft-shadow space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase">Today&apos;s Revenue</span>
            <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
          </div>
          <div className="text-lg font-black text-slate-900 font-mono">{formatCurrency(todayRevenue)}</div>
          <div className="text-[11px] text-slate-400 font-medium">{todayOrders.length} Orders</div>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-slate-100 soft-shadow space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase">Cash</span>
            <DollarSign className="h-3.5 w-3.5 text-emerald-600" />
          </div>
          <div className="text-lg font-black text-emerald-600 font-mono">{formatCurrency(todayCash + todaySplitCash)}</div>
          <div className="text-[11px] text-slate-400 font-medium">Incl. split cash</div>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-slate-100 soft-shadow space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase">M-Pesa</span>
            <Smartphone className="h-3.5 w-3.5 text-purple-600" />
          </div>
          <div className="text-lg font-black text-purple-700 font-mono">{formatCurrency(todayMpesa)}</div>
          <div className="text-[11px] text-slate-400 font-medium">STK Push</div>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-slate-100 soft-shadow space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase">Credit Issued</span>
            <CreditCard className="h-3.5 w-3.5 text-amber-600" />
          </div>
          <div className="text-lg font-black text-amber-600 font-mono">{formatCurrency(todayCredit)}</div>
          <div className="text-[11px] text-slate-400 font-medium">Outstanding</div>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-slate-100 soft-shadow space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase">Total Orders</span>
            <Receipt className="h-3.5 w-3.5 text-slate-500" />
          </div>
          <div className="text-lg font-black text-slate-900 font-mono">{todayOrders.length}</div>
          <div className="text-[11px] text-slate-400 font-medium">Today</div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-3xl border border-slate-100 soft-shadow flex flex-wrap gap-3 items-center">
        <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-700">
          <Calendar className="h-3.5 w-3.5 text-slate-400" />
          <span>Period:</span>
        </div>
        <div className="flex space-x-1.5">
          {(["today", "week", "month", "all"] as const).map((range) => (
            <button
              key={range}
              onClick={() => setDateRange(range)}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all ${
                dateRange === range
                  ? "bg-slate-900 text-white"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {range === "today" ? "Today" : range === "week" ? "7 Days" : range === "month" ? "30 Days" : "All Time"}
            </button>
          ))}
        </div>

        <div className="h-5 w-px bg-slate-200 hidden sm:block" />

        <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-700">
          <Filter className="h-3.5 w-3.5 text-slate-400" />
          <span>Status:</span>
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="text-xs p-1.5 bg-slate-50 border border-slate-100 rounded-xl font-medium text-slate-900 focus:outline-none"
        >
          <option value="ALL">All Status</option>
          <option value="PENDING">Pending</option>
          <option value="PROCESSING">Processing</option>
          <option value="PACKED">Packed</option>
          <option value="DELIVERED">Delivered</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {/* Transactions Table */}
      <div className="bg-white border border-slate-100 rounded-3xl soft-shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[800px]">
            <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-100 uppercase text-[10px] whitespace-nowrap">
              <tr>
                <th className="p-4">Order #</th>
                <th className="p-4">Customer</th>
                <th className="p-4 text-center">Items</th>
                <th className="p-4 text-right">Total</th>
                <th className="p-4 text-right">Paid</th>
                <th className="p-4 text-center">Payment</th>
                <th className="p-4 text-center">Status</th>
                {userRole === "ADMIN" && <th className="p-4">Staff</th>}
                <th className="p-4">Date</th>
                <th className="p-4 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={10} className="p-12 text-center text-slate-400">Loading transactions...</td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-12 text-center text-slate-400">No transactions found for this period.</td>
                </tr>
              ) : (
                orders.map((order) => (
                  <React.Fragment key={order.id}>
                    <tr
                      onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
                      className="hover:bg-slate-50/60 cursor-pointer transition-colors"
                    >
                      <td className="p-4 font-mono font-bold text-slate-900 whitespace-nowrap">{order.orderNumber}</td>
                      <td className="p-4">
                        <div className="font-bold text-slate-900">{order.customerName}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{order.customerPhone}</div>
                      </td>
                      <td className="p-4 text-center font-bold text-slate-900">{order.items.length}</td>
                      <td className="p-4 text-right font-extrabold text-slate-900 font-mono whitespace-nowrap">
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td className="p-4 text-right font-bold text-emerald-600 font-mono whitespace-nowrap">
                        {formatCurrency(order.amountPaid)}
                      </td>
                      <td className="p-4 text-center whitespace-nowrap">
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${paymentColor(order.paymentMethod)}`}>
                          {order.paymentMethod === "SPLIT" ? "CASH+CREDIT" : order.paymentMethod}
                        </span>
                      </td>
                      <td className="p-4 text-center whitespace-nowrap">
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${statusColor(order.status)}`}>
                          {order.status}
                        </span>
                      </td>
                      {userRole === "ADMIN" && (
                        <td className="p-4 text-xs text-slate-500 font-medium whitespace-nowrap">
                          {order.createdBy?.name || "—"}
                        </td>
                      )}
                      <td className="p-4 text-xs text-slate-400 whitespace-nowrap">{formatDate(order.createdAt)}</td>
                      <td className="p-4 text-slate-400">
                        {expandedOrder === order.id ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      </td>
                    </tr>

                    {/* Expanded Row — Item Details */}
                    {expandedOrder === order.id && (
                      <tr>
                        <td colSpan={10} className="px-6 py-4 bg-slate-50/50">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <div className="text-xs font-extrabold text-slate-700">Order Items</div>
                              <div className="border border-slate-100 rounded-2xl overflow-hidden bg-white">
                                <table className="w-full text-xs">
                                  <thead className="bg-slate-50 text-[10px] font-bold text-slate-600 uppercase">
                                    <tr>
                                      <th className="p-2.5 text-left">Product</th>
                                      <th className="p-2.5 text-center">Qty</th>
                                      <th className="p-2.5 text-right">Unit Price</th>
                                      <th className="p-2.5 text-right">Line Total</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {order.items.map((item, idx) => (
                                      <tr key={idx}>
                                        <td className="p-2.5 font-bold text-slate-900">
                                          {item.productName}
                                          <span className="text-slate-400 font-normal ml-1">({item.unit})</span>
                                        </td>
                                        <td className="p-2.5 text-center font-mono font-bold">{item.quantity}</td>
                                        <td className="p-2.5 text-right font-mono text-slate-500">{formatCurrency(item.unitPrice)}</td>
                                        <td className="p-2.5 text-right font-mono font-bold text-slate-900">{formatCurrency(item.totalPrice)}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>

                            <div className="space-y-2">
                              <div className="text-xs font-extrabold text-slate-700">Payment Details</div>
                              <div className="bg-white border border-slate-100 rounded-2xl p-3.5 space-y-2 text-xs">
                                <div className="flex justify-between">
                                  <span className="text-slate-500">Order Total:</span>
                                  <span className="font-bold font-mono">{formatCurrency(order.totalAmount)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-500">Amount Paid:</span>
                                  <span className="font-bold font-mono text-emerald-600">{formatCurrency(order.amountPaid)}</span>
                                </div>
                                {order.totalAmount > order.amountPaid && (
                                  <div className="flex justify-between">
                                    <span className="text-slate-500">Credit Balance:</span>
                                    <span className="font-bold font-mono text-amber-600">
                                      {formatCurrency(order.totalAmount - order.amountPaid)}
                                    </span>
                                  </div>
                                )}
                                <div className="flex justify-between border-t border-slate-100 pt-2">
                                  <span className="text-slate-500">Payment Method:</span>
                                  <span className="font-bold uppercase">
                                    {order.paymentMethod === "SPLIT" ? "Cash + Credit" : order.paymentMethod}
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-500">Payment Status:</span>
                                  <span className="font-bold uppercase">{order.paymentStatus}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-500">Order Type:</span>
                                  <span className="font-bold uppercase">{order.orderType === "PHONE" ? "Phone" : "Walk-In"}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-500">Processed By:</span>
                                  <span className="font-bold">{order.createdBy?.name || "—"}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
