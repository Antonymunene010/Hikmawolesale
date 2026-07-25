"use client";

import React, { useState, useEffect } from "react";
import { formatCurrency, formatDate, exportToCSV } from "@/lib/utils";
import { Receipt, Calendar, Filter, TrendingUp, DollarSign, Smartphone, CreditCard, ChevronDown, ChevronUp, RefreshCw, Download } from "lucide-react";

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

  const handleExportCSV = () => {
    const headers = [
      "Order Number",
      "Customer Name",
      "Phone",
      "Items Count",
      "Total Amount (KES)",
      "Amount Paid (KES)",
      "Payment Method",
      "Payment Status",
      "Order Status",
      "Processed By",
      "Date",
    ];

    const rows = orders.map((o) => [
      o.orderNumber,
      o.customerName,
      o.customerPhone,
      o.items.length,
      o.totalAmount,
      o.amountPaid,
      o.paymentMethod,
      o.paymentStatus,
      o.status,
      o.createdBy?.name || "N/A",
      formatDate(o.createdAt),
    ]);

    exportToCSV("Transactions_Report", headers, rows);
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
      case "DELIVERED": return "badge-dot badge-dot-emerald bg-emerald-50 text-emerald-700";
      case "PENDING": return "badge-dot badge-dot-rose bg-red-50 text-red-600";
      case "PROCESSING": return "badge-dot badge-dot-amber bg-amber-50 text-amber-700";
      case "PACKED": return "badge-dot badge-dot-blue bg-blue-50 text-blue-700";
      case "CANCELLED": return "badge-dot badge-dot-zinc bg-zinc-100 text-zinc-500";
      default: return "bg-zinc-100 text-zinc-600";
    }
  };

  const paymentColor = (method: string) => {
    switch (method) {
      case "CASH": return "bg-emerald-50 text-emerald-700";
      case "MPESA": return "bg-purple-50 text-purple-700";
      case "CREDIT": return "bg-amber-50 text-amber-700";
      case "SPLIT": return "bg-blue-50 text-blue-700";
      default: return "bg-zinc-100 text-zinc-600";
    }
  };

  const summaryCards = [
    { label: "Today's Revenue", value: formatCurrency(todayRevenue), sub: `${todayOrders.length} Orders`, icon: TrendingUp, iconColor: "text-emerald-600", iconBg: "bg-emerald-50" },
    { label: "Cash", value: formatCurrency(todayCash + todaySplitCash), sub: "Incl. split cash", icon: DollarSign, iconColor: "text-emerald-600", iconBg: "bg-emerald-50", valueColor: "text-emerald-600" },
    { label: "M-Pesa", value: formatCurrency(todayMpesa), sub: "STK Push", icon: Smartphone, iconColor: "text-purple-600", iconBg: "bg-purple-50", valueColor: "text-purple-700" },
    { label: "Credit Issued", value: formatCurrency(todayCredit), sub: "Outstanding", icon: CreditCard, iconColor: "text-amber-600", iconBg: "bg-amber-50", valueColor: "text-amber-600" },
    { label: "Total Orders", value: String(todayOrders.length), sub: "Today", icon: Receipt, iconColor: "text-zinc-500", iconBg: "bg-zinc-100" },
  ];

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-5">
      {/* Header */}
      <div className="card p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 animate-fadeIn">
        <div className="flex items-center space-x-3.5">
          <div className="gradient-primary text-white p-3 rounded-xl shadow-sm">
            <Receipt className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-zinc-900">Transaction History</h2>
            <p className="text-xs text-zinc-400 font-medium">
              {userRole === "COUNTER" ? "Your Sales Activity" : "All Staff Sales & Orders"}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleExportCSV}
            className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors shadow-sm"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={fetchOrders}
            className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Daily Revenue Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {summaryCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className={`card card-hover p-4 space-y-2 animate-fadeIn delay-${Math.min(idx + 1, 5)}`}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase text-zinc-400">{card.label}</span>
                <div className={`p-1.5 rounded-lg ${card.iconBg}`}>
                  <Icon className={`h-3.5 w-3.5 ${card.iconColor}`} />
                </div>
              </div>
              <div className={`text-lg font-extrabold font-mono ${card.valueColor || "text-zinc-900"}`}>{card.value}</div>
              <div className="text-[11px] text-zinc-400 font-medium">{card.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Filters Bar */}
      <div className="card p-4 flex flex-wrap gap-3 items-center animate-fadeIn">
        <div className="flex items-center space-x-1.5 text-xs font-semibold text-zinc-600">
          <Calendar className="h-3.5 w-3.5 text-zinc-400" />
          <span>Period:</span>
        </div>
        <div className="flex space-x-1.5">
          {(["today", "week", "month", "all"] as const).map((range) => (
            <button
              key={range}
              onClick={() => setDateRange(range)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                dateRange === range
                  ? "gradient-primary text-white shadow-sm"
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
              }`}
            >
              {range === "today" ? "Today" : range === "week" ? "7 Days" : range === "month" ? "30 Days" : "All Time"}
            </button>
          ))}
        </div>

        <div className="h-5 w-px bg-zinc-200 hidden sm:block" />

        <div className="flex items-center space-x-1.5 text-xs font-semibold text-zinc-600">
          <Filter className="h-3.5 w-3.5 text-zinc-400" />
          <span>Status:</span>
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="text-xs p-2 input-clean font-medium text-zinc-900"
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
      <div className="card overflow-hidden animate-fadeIn">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[800px] table-clean">
            <thead className="bg-zinc-50 text-zinc-500 font-semibold uppercase text-[10px] whitespace-nowrap">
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
            <tbody className="font-medium">
              {loading ? (
                <tr>
                  <td colSpan={10} className="p-12 text-center text-zinc-400">Loading transactions...</td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-12 text-center text-zinc-400">No transactions found for this period.</td>
                </tr>
              ) : (
                orders.map((order) => (
                  <React.Fragment key={order.id}>
                    <tr
                      onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
                      className="cursor-pointer transition-colors"
                    >
                      <td className="p-4 font-mono font-semibold text-zinc-900 whitespace-nowrap">{order.orderNumber}</td>
                      <td className="p-4">
                        <div className="font-semibold text-zinc-900">{order.customerName}</div>
                        <div className="text-[11px] text-zinc-400 font-mono">{order.customerPhone}</div>
                      </td>
                      <td className="p-4 text-center font-semibold text-zinc-900">{order.items.length}</td>
                      <td className="p-4 text-right font-bold text-zinc-900 font-mono whitespace-nowrap">
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td className="p-4 text-right font-semibold text-emerald-600 font-mono whitespace-nowrap">
                        {formatCurrency(order.amountPaid)}
                      </td>
                      <td className="p-4 text-center whitespace-nowrap">
                        <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full uppercase ${paymentColor(order.paymentMethod)}`}>
                          {order.paymentMethod === "SPLIT" ? "CASH+CREDIT" : order.paymentMethod}
                        </span>
                      </td>
                      <td className="p-4 text-center whitespace-nowrap">
                        <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full uppercase ${statusColor(order.status)}`}>
                          {order.status}
                        </span>
                      </td>
                      {userRole === "ADMIN" && (
                        <td className="p-4 text-xs text-zinc-500 font-medium whitespace-nowrap">
                          {order.createdBy?.name || "—"}
                        </td>
                      )}
                      <td className="p-4 text-xs text-zinc-400 whitespace-nowrap">{formatDate(order.createdAt)}</td>
                      <td className="p-4 text-zinc-400">
                        {expandedOrder === order.id ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      </td>
                    </tr>

                    {/* Expanded Row */}
                    {expandedOrder === order.id && (
                      <tr>
                        <td colSpan={10} className="px-6 py-5 bg-zinc-50/50">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fadeIn">
                            <div className="space-y-2">
                              <div className="text-xs font-bold text-zinc-700">Order Items</div>
                              <div className="rounded-xl overflow-hidden bg-white" style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
                                <table className="w-full text-xs">
                                  <thead className="bg-zinc-50 text-[10px] font-semibold text-zinc-500 uppercase">
                                    <tr>
                                      <th className="p-2.5 text-left">Product</th>
                                      <th className="p-2.5 text-center">Qty</th>
                                      <th className="p-2.5 text-right">Unit Price</th>
                                      <th className="p-2.5 text-right">Line Total</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {order.items.map((item, idx) => (
                                      <tr key={idx}>
                                        <td className="p-2.5 font-semibold text-zinc-900">
                                          {item.productName}
                                          <span className="text-zinc-400 font-normal ml-1">({item.unit})</span>
                                        </td>
                                        <td className="p-2.5 text-center font-mono font-semibold">{item.quantity}</td>
                                        <td className="p-2.5 text-right font-mono text-zinc-500">{formatCurrency(item.unitPrice)}</td>
                                        <td className="p-2.5 text-right font-mono font-semibold text-zinc-900">{formatCurrency(item.totalPrice)}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>

                            <div className="space-y-2">
                              <div className="text-xs font-bold text-zinc-700">Payment Details</div>
                              <div className="bg-white rounded-xl p-4 space-y-2 text-xs" style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
                                <div className="flex justify-between">
                                  <span className="text-zinc-500">Order Total:</span>
                                  <span className="font-semibold font-mono">{formatCurrency(order.totalAmount)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-zinc-500">Amount Paid:</span>
                                  <span className="font-semibold font-mono text-emerald-600">{formatCurrency(order.amountPaid)}</span>
                                </div>
                                {order.totalAmount > order.amountPaid && (
                                  <div className="flex justify-between">
                                    <span className="text-zinc-500">Credit Balance:</span>
                                    <span className="font-semibold font-mono text-amber-600">
                                      {formatCurrency(order.totalAmount - order.amountPaid)}
                                    </span>
                                  </div>
                                )}
                                <div className="flex justify-between border-t border-zinc-100 pt-2">
                                  <span className="text-zinc-500">Payment Method:</span>
                                  <span className="font-semibold uppercase">
                                    {order.paymentMethod === "SPLIT" ? "Cash + Credit" : order.paymentMethod}
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-zinc-500">Payment Status:</span>
                                  <span className="font-semibold uppercase">{order.paymentStatus}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-zinc-500">Order Type:</span>
                                  <span className="font-semibold uppercase">{order.orderType === "PHONE" ? "Phone" : "Walk-In"}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-zinc-500">Processed By:</span>
                                  <span className="font-semibold">{order.createdBy?.name || "—"}</span>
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
