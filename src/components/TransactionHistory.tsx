"use client";

import React, { useState, useEffect } from "react";
import { formatCurrency, formatDate, exportToCSV } from "@/lib/utils";
import { Receipt, Calendar, Filter, TrendingUp, DollarSign, Smartphone, CreditCard, RefreshCw, Download, Printer, X, User, Phone, MapPin } from "lucide-react";
import { ThermalReceipt } from "./ThermalReceipt";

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
  notes?: string | null;
  createdAt: string;
  createdBy: { id: string; name: string; role: string };
  customer?: { id: string; name: string; phone: string; location: string } | null;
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
  const [isCompactView, setIsCompactView] = useState(true);

  // Selected Order for Detail Modal
  const [selectedOrderDetail, setSelectedOrderDetail] = useState<Order | null>(null);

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
      "Served By Staff",
      "Timestamp",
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
          <div className="gradient-primary text-white p-3 rounded-xl shadow-xs">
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
            className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors shadow-xs"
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

      {/* Filters & View Mode Bar */}
      <div className="card p-4 flex flex-wrap gap-3 items-center justify-between animate-fadeIn">
        <div className="flex flex-wrap gap-3 items-center">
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
                    ? "gradient-primary text-white shadow-xs"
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

        {/* View Density Toggle (Compact Rows vs Full View) */}
        <div className="flex bg-zinc-100 p-1 rounded-xl">
          <button
            onClick={() => setIsCompactView(true)}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
              isCompactView
                ? "bg-white text-zinc-900 shadow-xs"
                : "text-zinc-500 hover:text-zinc-800"
            }`}
          >
            Compact Table
          </button>
          <button
            onClick={() => setIsCompactView(false)}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
              !isCompactView
                ? "bg-white text-zinc-900 shadow-xs"
                : "text-zinc-500 hover:text-zinc-800"
            }`}
          >
            Detailed View
          </button>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="card overflow-hidden animate-fadeIn">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[800px] table-clean">
            <thead className="bg-zinc-50 text-zinc-500 font-semibold uppercase text-[10px] whitespace-nowrap border-b border-zinc-100">
              <tr>
                <th className={isCompactView ? "py-2.5 px-3" : "p-4"}>Order #</th>
                <th className={isCompactView ? "py-2.5 px-3" : "p-4"}>Customer</th>
                <th className={isCompactView ? "py-2.5 px-3 text-center" : "p-4 text-center"}>Items</th>
                <th className={isCompactView ? "py-2.5 px-3 text-right" : "p-4 text-right"}>Total</th>
                <th className={isCompactView ? "py-2.5 px-3 text-right" : "p-4 text-right"}>Paid</th>
                <th className={isCompactView ? "py-2.5 px-3 text-center" : "p-4 text-center"}>Payment</th>
                <th className={isCompactView ? "py-2.5 px-3 text-center" : "p-4 text-center"}>Status</th>
                {userRole === "ADMIN" && <th className={isCompactView ? "py-2.5 px-3" : "p-4"}>Served By</th>}
                <th className={isCompactView ? "py-2.5 px-3" : "p-4"}>Date & Time</th>
              </tr>
            </thead>
            <tbody className="font-medium divide-y divide-zinc-50">
              {loading ? (
                <tr>
                  <td colSpan={9} className="p-12 text-center text-zinc-400">Loading transactions...</td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-12 text-center text-zinc-400">No transactions found for this period.</td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => setSelectedOrderDetail(order)}
                    className="cursor-pointer transition-colors hover:bg-zinc-50/80"
                  >
                    <td className={`${isCompactView ? "py-2 px-3 text-xs" : "p-4"} font-mono font-bold text-zinc-900 whitespace-nowrap`}>
                      {order.orderNumber}
                    </td>
                    <td className={isCompactView ? "py-2 px-3" : "p-4"}>
                      <div className="font-semibold text-zinc-900 leading-tight">{order.customerName}</div>
                      {!isCompactView && <div className="text-[11px] text-zinc-400 font-mono">{order.customerPhone}</div>}
                    </td>
                    <td className={`${isCompactView ? "py-2 px-3" : "p-4"} text-center font-bold text-zinc-900 font-mono`}>
                      {order.items.length}
                    </td>
                    <td className={`${isCompactView ? "py-2 px-3" : "p-4"} text-right font-bold text-zinc-900 font-mono whitespace-nowrap`}>
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className={`${isCompactView ? "py-2 px-3" : "p-4"} text-right font-semibold text-emerald-600 font-mono whitespace-nowrap`}>
                      {formatCurrency(order.amountPaid)}
                    </td>
                    <td className={`${isCompactView ? "py-2 px-3" : "p-4"} text-center whitespace-nowrap`}>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${paymentColor(order.paymentMethod)}`}>
                        {order.paymentMethod === "SPLIT" ? "CASH+CREDIT" : order.paymentMethod}
                      </span>
                    </td>
                    <td className={`${isCompactView ? "py-2 px-3" : "p-4"} text-center whitespace-nowrap`}>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${statusColor(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                    {userRole === "ADMIN" && (
                      <td className={`${isCompactView ? "py-2 px-3" : "p-4"} text-xs text-zinc-500 font-medium whitespace-nowrap`}>
                        {order.createdBy?.name || "—"}
                      </td>
                    )}
                    <td className={`${isCompactView ? "py-2 px-3" : "p-4"} text-xs text-zinc-400 whitespace-nowrap`}>
                      {formatDate(order.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rich Transaction Detail Modal/Sheet */}
      {selectedOrderDetail && (
        <div className="fixed inset-0 overlay-glass flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="card max-w-lg w-full p-6 space-y-5 animate-slideUp max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center pb-3 border-b border-zinc-100">
              <div>
                <span className="font-mono font-bold text-base text-zinc-900">Order #{selectedOrderDetail.orderNumber}</span>
                <p className="text-xs text-zinc-400 font-medium">{formatDate(selectedOrderDetail.createdAt)}</p>
              </div>
              <button
                onClick={() => setSelectedOrderDetail(null)}
                className="text-zinc-400 hover:text-zinc-600 font-bold p-1.5 rounded-lg hover:bg-zinc-100 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 space-y-4 pr-1">
              {/* Customer & Staff Attribution Cards */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-zinc-50 rounded-xl space-y-1">
                  <div className="text-[10px] font-bold text-zinc-400 uppercase">Customer Details</div>
                  <div className="font-semibold text-zinc-900">{selectedOrderDetail.customerName}</div>
                  <div className="text-zinc-500 font-mono text-[11px] flex items-center space-x-1">
                    <Phone className="h-3 w-3 text-zinc-400" />
                    <span>{selectedOrderDetail.customerPhone}</span>
                  </div>
                  {selectedOrderDetail.customer?.location && (
                    <div className="text-zinc-500 text-[11px] flex items-center space-x-1">
                      <MapPin className="h-3 w-3 text-zinc-400" />
                      <span>{selectedOrderDetail.customer.location}</span>
                    </div>
                  )}
                </div>

                <div className="p-3 bg-emerald-50/60 rounded-xl space-y-1">
                  <div className="text-[10px] font-bold text-emerald-700 uppercase">Staff Attribution</div>
                  <div className="font-semibold text-zinc-900 flex items-center space-x-1">
                    <User className="h-3.5 w-3.5 text-emerald-600" />
                    <span>{selectedOrderDetail.createdBy?.name || "System"}</span>
                  </div>
                  <div className="text-emerald-700 text-[11px] font-semibold uppercase">
                    Role: {selectedOrderDetail.createdBy?.role || "Staff"}
                  </div>
                </div>
              </div>

              {/* Order Items Table */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-zinc-800">Purchased Items ({selectedOrderDetail.items.length})</div>
                <div className="rounded-xl overflow-hidden bg-white border border-zinc-100">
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
                      {selectedOrderDetail.items.map((item, idx) => (
                        <tr key={idx} className="border-t border-zinc-50">
                          <td className="p-2.5 font-semibold text-zinc-900">
                            {item.productName}
                            <span className="text-zinc-400 font-normal ml-1">({item.unit})</span>
                          </td>
                          <td className="p-2.5 text-center font-mono font-bold">{item.quantity}</td>
                          <td className="p-2.5 text-right font-mono text-zinc-500">{formatCurrency(item.unitPrice)}</td>
                          <td className="p-2.5 text-right font-mono font-bold text-zinc-900">{formatCurrency(item.totalPrice)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Payment Summary */}
              <div className="p-4 bg-zinc-50 rounded-xl space-y-2 text-xs">
                <div className="flex justify-between font-medium">
                  <span className="text-zinc-500">Total Order Amount:</span>
                  <span className="font-mono font-bold text-zinc-900">{formatCurrency(selectedOrderDetail.totalAmount)}</span>
                </div>
                <div className="flex justify-between font-medium">
                  <span className="text-zinc-500">Amount Paid:</span>
                  <span className="font-mono font-semibold text-emerald-600">{formatCurrency(selectedOrderDetail.amountPaid)}</span>
                </div>
                {selectedOrderDetail.totalAmount > selectedOrderDetail.amountPaid && (
                  <div className="flex justify-between font-medium">
                    <span className="text-zinc-500">Credit Balance Added:</span>
                    <span className="font-mono font-bold text-amber-600">
                      {formatCurrency(selectedOrderDetail.totalAmount - selectedOrderDetail.amountPaid)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-zinc-200/80 pt-2 font-medium">
                  <span className="text-zinc-500">Payment Method:</span>
                  <span className="font-semibold uppercase">
                    {selectedOrderDetail.paymentMethod === "SPLIT" ? "Cash + Credit" : selectedOrderDetail.paymentMethod}
                  </span>
                </div>
                <div className="flex justify-between font-medium">
                  <span className="text-zinc-500">Order Status:</span>
                  <span className="font-semibold uppercase">{selectedOrderDetail.status}</span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-100 flex space-x-3">
              <button
                onClick={() => window.print()}
                className="flex-1 py-3 gradient-primary text-white rounded-xl font-semibold text-xs flex items-center justify-center space-x-2 shadow-md glow-primary"
              >
                <Printer className="h-4 w-4" />
                <span>Print Receipt</span>
              </button>
              <button
                onClick={() => setSelectedOrderDetail(null)}
                className="px-4 py-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl font-semibold text-xs transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
