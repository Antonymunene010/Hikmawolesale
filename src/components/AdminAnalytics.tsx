"use client";

import React, { useState, useEffect } from "react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { TrendingUp, DollarSign, Smartphone, CreditCard, AlertTriangle, History, User, ShoppingCart, Package, ArrowRight, RefreshCw, Receipt, Clock, CheckCircle, Store, Truck, RotateCcw } from "lucide-react";

interface Stats {
  totalRevenue: number;
  cashRevenue: number;
  mpesaRevenue: number;
  creditRevenue: number;
  totalOrdersCount: number;
  totalCustomersCount: number;
  lowStockCount: number;
}

interface Product {
  id: string;
  name: string;
  sku: string;
  stockQuantity: number;
  reorderLevel: number;
  unit: string;
  sellingPrice: number;
}

interface RecentOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  totalAmount: number;
  createdAt: string;
  createdBy?: { name: string } | null;
}

interface AuditEntry {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  action: string;
  details: string;
  createdAt: string;
}

interface StaffPerformance {
  staffId: string;
  staffName: string;
  staffEmail: string;
  staffRole: string;
  ordersCount: number;
  totalSales: number;
  totalCashCollected: number;
  totalMpesaCollected: number;
  totalCreditIssued: number;
  lastOrderAt: string | null;
}

interface AdminAnalyticsProps {
  onNavigate?: (tab: string) => void;
}

export const AdminAnalytics: React.FC<AdminAnalyticsProps> = ({ onNavigate }) => {
  const [timeframe, setTimeframe] = useState<"today" | "week" | "month" | "all">("today");
  const [stats, setStats] = useState<Stats | null>(null);
  const [staffPerformance, setStaffPerformance] = useState<StaffPerformance[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // Confirmation Modal state
  const [confirmRestock, setConfirmRestock] = useState<{ product: Product; delta: number } | null>(null);

  useEffect(() => {
    fetchAnalyticsData();
  }, [timeframe]);

  const getDateRangeParams = () => {
    const now = new Date();
    let dateFrom = "";
    const dateTo = now.toISOString().split("T")[0];

    if (timeframe === "today") {
      dateFrom = dateTo;
    } else if (timeframe === "week") {
      const weekAgo = new Date(now);
      weekAgo.setDate(weekAgo.getDate() - 7);
      dateFrom = weekAgo.toISOString().split("T")[0];
    } else if (timeframe === "month") {
      const monthAgo = new Date(now);
      monthAgo.setDate(monthAgo.getDate() - 30);
      dateFrom = monthAgo.toISOString().split("T")[0];
    }

    return { dateFrom, dateTo };
  };

  const fetchAnalyticsData = async () => {
    setLoading(true);
    try {
      const { dateFrom, dateTo } = getDateRangeParams();
      const orderParams = new URLSearchParams();
      if (dateFrom) orderParams.set("dateFrom", dateFrom);
      if (dateTo && timeframe !== "all") orderParams.set("dateTo", dateTo);

      const staffParams = new URLSearchParams();
      if (dateFrom) staffParams.set("dateFrom", dateFrom);
      if (dateTo && timeframe !== "all") staffParams.set("dateTo", dateTo);

      const [resOrders, resCust, resProd, resAudit, resStaff] = await Promise.all([
        fetch(`/api/orders?${orderParams.toString()}`),
        fetch("/api/customers"),
        fetch("/api/products"),
        fetch("/api/audit-logs?limit=50"),
        fetch(`/api/analytics/staff-performance?${staffParams.toString()}`),
      ]);

      const dataOrders = await resOrders.json();
      const dataCust = await resCust.json();
      const dataProd = await resProd.json();
      const dataAudit = await resAudit.json();
      const dataStaff = await resStaff.json();

      const orders: RecentOrder[] = dataOrders.orders || [];
      const customers = dataCust.customers || [];
      const products: Product[] = dataProd.products || [];

      const totalRev = orders.reduce((sum: number, o: any) => sum + (o.totalAmount || 0), 0);
      const cashRev = orders
        .filter((o: any) => o.paymentMethod === "CASH")
        .reduce((sum: number, o: any) => sum + (o.totalAmount || 0), 0);
      const mpesaRev = orders
        .filter((o: any) => o.paymentMethod === "MPESA")
        .reduce((sum: number, o: any) => sum + (o.totalAmount || 0), 0);
      const creditRev = orders
        .filter((o: any) => o.paymentMethod === "CREDIT" || o.paymentMethod === "SPLIT")
        .reduce((sum: number, o: any) => sum + Math.max(0, (o.totalAmount || 0) - (o.amountPaid || 0)), 0);

      const urgentLow = products.filter((p) => p.stockQuantity <= p.reorderLevel);

      setStats({
        totalRevenue: totalRev,
        cashRevenue: cashRev,
        mpesaRevenue: mpesaRev,
        creditRevenue: creditRev,
        totalOrdersCount: orders.length,
        totalCustomersCount: customers.length,
        lowStockCount: urgentLow.length,
      });

      setStaffPerformance(dataStaff.staffPerformance || []);
      setLowStockProducts(urgentLow);
      setRecentOrders(orders.slice(0, 10));
      setAuditLogs(dataAudit.logs || []);
    } catch (err) {
      console.error("Fetch analytics error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleExecuteRestock = async () => {
    if (!confirmRestock) return;
    try {
      const res = await fetch(`/api/products/${confirmRestock.product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stockAdjustment: confirmRestock.delta }),
      });
      if (res.ok) {
        setConfirmRestock(null);
        fetchAnalyticsData();
      }
    } catch (err) {
      console.error("Restock error:", err);
    }
  };

  const statCards = stats
    ? [
        { label: "Total Sales Revenue", value: formatCurrency(stats.totalRevenue), sub: `${stats.totalOrdersCount} Total Orders`, icon: TrendingUp, iconColor: "text-emerald-600", iconBg: "bg-emerald-50" },
        { label: "Cash in Tills", value: formatCurrency(stats.cashRevenue), sub: "Counter Cash", icon: DollarSign, iconColor: "text-emerald-600", iconBg: "bg-emerald-50" },
        { label: "M-Pesa STK Revenue", value: formatCurrency(stats.mpesaRevenue), sub: "Daraja Settlements", icon: Smartphone, iconColor: "text-purple-600", iconBg: "bg-purple-50", valueColor: "text-purple-700" },
        { label: "Credit Sales", value: formatCurrency(stats.creditRevenue), sub: "Customer Credit", icon: CreditCard, iconColor: "text-amber-600", iconBg: "bg-amber-50", valueColor: "text-amber-600" },
      ]
    : [];

  const revenueBreakdown = stats
    ? [
        { label: "Cash", pct: stats.totalRevenue ? Math.round((stats.cashRevenue / stats.totalRevenue) * 100) : 0, color: "from-emerald-500 to-emerald-400" },
        { label: "M-Pesa STK Push", pct: stats.totalRevenue ? Math.round((stats.mpesaRevenue / stats.totalRevenue) * 100) : 0, color: "from-purple-600 to-purple-400" },
        { label: "Customer Credit", pct: stats.totalRevenue ? Math.round((stats.creditRevenue / stats.totalRevenue) * 100) : 0, color: "from-amber-500 to-amber-400" },
      ]
    : [];

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const statusColor = (status: string) => {
    switch (status) {
      case "DELIVERED": return "bg-emerald-50 text-emerald-700";
      case "PENDING": return "bg-red-50 text-red-600";
      case "PROCESSING": return "bg-amber-50 text-amber-700";
      case "PACKED": return "bg-blue-50 text-blue-700";
      default: return "bg-zinc-100 text-zinc-600";
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-6">
      {/* Header Card */}
      <div className="card p-6 space-y-5 animate-fadeIn">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-black text-zinc-900 tracking-tight">{greeting}, Ahmed</h1>
            <p className="text-xs text-zinc-400 font-medium">Real-Time Wholesale Sales, Till Balances & Business Operations · Lamu Town</p>
          </div>

          <div className="flex items-center space-x-2">
            {/* Configurable Sales Timeframe Filter */}
            <div className="flex bg-zinc-100 p-1 rounded-xl">
              {(["today", "week", "month", "all"] as const).map((tf) => (
                <button
                  key={tf}
                  onClick={() => setTimeframe(tf)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    timeframe === tf
                      ? "gradient-primary text-white shadow-xs"
                      : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  {tf === "today" ? "Daily" : tf === "week" ? "7 Days" : tf === "month" ? "30 Days" : "All Time"}
                </button>
              ))}
            </div>

            <button
              onClick={fetchAnalyticsData}
              className="px-3.5 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Quick Action Buttons */}
        <div className="pt-4 border-t border-zinc-100">
          <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2">
            Quick Actions Shortcuts
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
            <button
              onClick={() => onNavigate?.("pos")}
              className="p-2.5 bg-zinc-50 hover:bg-emerald-50 text-zinc-800 hover:text-emerald-700 rounded-xl font-semibold text-xs transition-all flex items-center space-x-2 border border-zinc-100/80"
            >
              <ShoppingCart className="h-4 w-4 text-emerald-600" />
              <span>Launch POS</span>
            </button>

            <button
              onClick={() => onNavigate?.("delivery")}
              className="p-2.5 bg-zinc-50 hover:bg-purple-50 text-zinc-800 hover:text-purple-700 rounded-xl font-semibold text-xs transition-all flex items-center space-x-2 border border-zinc-100/80"
            >
              <Truck className="h-4 w-4 text-purple-600" />
              <span>Riders / Delivery</span>
            </button>

            <button
              onClick={() => onNavigate?.("refunds")}
              className="p-2.5 bg-zinc-50 hover:bg-rose-50 text-zinc-800 hover:text-rose-700 rounded-xl font-semibold text-xs transition-all flex items-center space-x-2 border border-zinc-100/80"
            >
              <RotateCcw className="h-4 w-4 text-rose-600" />
              <span>Sales Refunds</span>
            </button>

            <button
              onClick={() => onNavigate?.("credit")}
              className="p-2.5 bg-zinc-50 hover:bg-blue-50 text-zinc-800 hover:text-blue-700 rounded-xl font-semibold text-xs transition-all flex items-center space-x-2 border border-zinc-100/80"
            >
              <CreditCard className="h-4 w-4 text-blue-600" />
              <span>Credit Accounts</span>
            </button>

            <button
              onClick={() => onNavigate?.("inventory")}
              className="p-2.5 bg-zinc-50 hover:bg-amber-50 text-zinc-800 hover:text-amber-700 rounded-xl font-semibold text-xs transition-all flex items-center space-x-2 border border-zinc-100/80"
            >
              <Package className="h-4 w-4 text-amber-600" />
              <span>Inventory Stock</span>
            </button>

            <button
              onClick={() => onNavigate?.("transactions")}
              className="p-2.5 bg-zinc-50 hover:bg-zinc-100 text-zinc-800 rounded-xl font-semibold text-xs transition-all flex items-center space-x-2 border border-zinc-100/80"
            >
              <Receipt className="h-4 w-4 text-zinc-600" />
              <span>Transactions</span>
            </button>
          </div>
        </div>
      </div>

      {loading || !stats ? (
        <div className="py-12 text-center text-zinc-400 font-medium text-sm">Loading dashboard...</div>
      ) : (
        <div className="space-y-6">
          {/* Key Hero Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {statCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <div key={card.label} className={`card card-hover p-5 space-y-3 animate-fadeIn delay-${idx + 1}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">{card.label}</span>
                    <div className={`p-2 rounded-lg ${card.iconBg}`}>
                      <Icon className={`h-4 w-4 ${card.iconColor}`} />
                    </div>
                  </div>
                  <div className={`text-2xl font-extrabold font-mono ${card.valueColor || "text-zinc-900"}`}>
                    {card.value}
                  </div>
                  <div className="text-xs text-zinc-400 font-medium">{card.sub}</div>
                </div>
              );
            })}
          </div>

          {/* Urgent Low Stock Alert Banner */}
          {lowStockProducts.length > 0 && (
            <div className="card p-5 bg-red-50/60 space-y-3 animate-fadeIn">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-red-700">
                  <AlertTriangle className="h-5 w-5" />
                  <span className="font-bold text-sm">Urgent Low Stock Warnings ({lowStockProducts.length} Items)</span>
                </div>
                <button
                  onClick={() => onNavigate?.("inventory")}
                  className="text-xs font-semibold text-red-700 hover:text-red-900 flex items-center space-x-1"
                >
                  <span>Open Stock Control</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {lowStockProducts.slice(0, 6).map((prod) => (
                  <div key={prod.id} className="p-3 bg-white rounded-xl shadow-xs space-y-2 flex justify-between items-center">
                    <div>
                      <div className="font-semibold text-xs text-zinc-900">{prod.name}</div>
                      <div className="text-[11px] text-red-600 font-bold font-mono">
                        {prod.stockQuantity} {prod.unit} left (Reorder at {prod.reorderLevel})
                      </div>
                    </div>

                    <div className="flex space-x-1">
                      <button
                        onClick={() => setConfirmRestock({ product: prod, delta: 10 })}
                        className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded-lg transition-colors"
                        title="Add 10 units"
                      >
                        +10
                      </button>
                      <button
                        onClick={() => setConfirmRestock({ product: prod, delta: 50 })}
                        className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded-lg transition-colors"
                        title="Add 50 units"
                      >
                        +50
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Shift Sales & Till Cash Handover Reconciliation Widget */}
          <div className="card p-6 space-y-4 animate-fadeIn delay-3">
            <div className="flex justify-between items-center pb-3 border-b border-zinc-100">
              <div className="flex items-center space-x-2">
                <Clock className="h-5 w-5 text-emerald-600" />
                <h3 className="font-bold text-sm text-zinc-900">Shift Till Sales & Cash Handover Summary</h3>
              </div>
              <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full">
                Active Till Session
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 bg-emerald-50/70 rounded-2xl space-y-1">
                <span className="text-[10px] font-bold uppercase text-emerald-800">Expected Till Cash (Handover)</span>
                <div className="text-xl font-extrabold text-emerald-700 font-mono">{formatCurrency(stats.cashRevenue)}</div>
                <div className="text-[11px] text-emerald-600 font-medium">Verify physical cash in counter drawer</div>
              </div>

              <div className="p-4 bg-purple-50/70 rounded-2xl space-y-1">
                <span className="text-[10px] font-bold uppercase text-purple-800">Direct M-Pesa STK Settlements</span>
                <div className="text-xl font-extrabold text-purple-700 font-mono">{formatCurrency(stats.mpesaRevenue)}</div>
                <div className="text-[11px] text-purple-600 font-medium">Received directly on Paybill/Till</div>
              </div>

              <div className="p-4 bg-amber-50/70 rounded-2xl space-y-1">
                <span className="text-[10px] font-bold uppercase text-amber-800">Credit Issued This Shift</span>
                <div className="text-xl font-extrabold text-amber-700 font-mono">{formatCurrency(stats.creditRevenue)}</div>
                <div className="text-[11px] text-amber-600 font-medium">Charged to approved customer ledgers</div>
              </div>
            </div>
          </div>

          {/* Cashier Sales Performance Breakdown Widget */}
          <div className="card p-6 space-y-4 animate-fadeIn delay-3">
            <div className="flex justify-between items-center pb-3 border-b border-zinc-100">
              <div className="flex items-center space-x-2">
                <User className="h-5 w-5 text-blue-600" />
                <h3 className="font-bold text-sm text-zinc-900">Cashier Sales Performance Breakdown</h3>
              </div>
              <span className="text-xs font-semibold bg-blue-50 text-blue-700 px-3 py-1 rounded-full uppercase">
                Per-Cashier Totals ({timeframe})
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs table-clean">
                <thead className="bg-zinc-50 text-zinc-500 font-semibold uppercase text-[10px]">
                  <tr>
                    <th className="p-3">Cashier / Staff</th>
                    <th className="p-3 text-center">Role</th>
                    <th className="p-3 text-center">Orders</th>
                    <th className="p-3 text-right">Cash</th>
                    <th className="p-3 text-right">M-Pesa</th>
                    <th className="p-3 text-right">Credit</th>
                    <th className="p-3 text-right">Total Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {staffPerformance.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-zinc-400">No cashier sales recorded for this period.</td>
                    </tr>
                  ) : (
                    staffPerformance.map((staff) => (
                      <tr key={staff.staffId} className="hover:bg-zinc-50/80 transition-colors">
                        <td className="p-3 font-semibold text-zinc-900">{staff.staffName}</td>
                        <td className="p-3 text-center">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-700 uppercase">
                            {staff.staffRole}
                          </span>
                        </td>
                        <td className="p-3 text-center font-mono font-bold">{staff.ordersCount}</td>
                        <td className="p-3 text-right font-mono font-semibold text-emerald-600">
                          {formatCurrency(staff.totalCashCollected)}
                        </td>
                        <td className="p-3 text-right font-mono font-semibold text-purple-600">
                          {formatCurrency(staff.totalMpesaCollected)}
                        </td>
                        <td className="p-3 text-right font-mono font-semibold text-amber-600">
                          {formatCurrency(staff.totalCreditIssued)}
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-zinc-900">
                          {formatCurrency(staff.totalSales)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Wholesale Orders Stream & Revenue Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Recent Orders List */}
            <div className="lg:col-span-7 card p-6 space-y-4 animate-fadeIn delay-4">
              <div className="flex justify-between items-center pb-3 border-b border-zinc-100">
                <div className="flex items-center space-x-2">
                  <Receipt className="h-4 w-4 text-emerald-600" />
                  <h3 className="font-bold text-sm text-zinc-900">Recent Wholesale Orders</h3>
                </div>
                <button
                  onClick={() => onNavigate?.("transactions")}
                  className="text-xs font-semibold text-emerald-600 hover:text-emerald-800 flex items-center space-x-1"
                >
                  <span>View All</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="space-y-2.5">
                {recentOrders.length === 0 ? (
                  <div className="py-8 text-center text-zinc-400 text-xs font-medium">No recent orders found.</div>
                ) : (
                  recentOrders.map((order) => (
                    <div
                      key={order.id}
                      onClick={() => onNavigate?.("transactions")}
                      className="p-3.5 bg-zinc-50 hover:bg-zinc-100/80 rounded-xl flex items-center justify-between transition-colors cursor-pointer text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="font-bold text-zinc-900 font-mono">{order.orderNumber}</div>
                        <div className="text-zinc-500 font-medium">
                          {order.customerName} · <span className="font-mono text-[11px]">{order.customerPhone}</span>
                        </div>
                      </div>

                      <div className="text-right space-y-1">
                        <div className="font-bold text-zinc-900 font-mono">{formatCurrency(order.totalAmount)}</div>
                        <span className={`text-[9px] font-semibold px-2 py-0.5 rounded-full uppercase ${statusColor(order.status)}`}>
                          {order.status}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Revenue Breakdown & System Audit Stream */}
            <div className="lg:col-span-5 space-y-6">
              <div className="card p-6 space-y-5 animate-fadeIn delay-4">
                <h3 className="font-bold text-sm text-zinc-900 pb-3 border-b border-zinc-100">
                  Revenue Share by Channel
                </h3>

                <div className="space-y-4">
                  {revenueBreakdown.map((item) => (
                    <div key={item.label}>
                      <div className="flex justify-between text-xs font-semibold text-zinc-700 mb-1.5">
                        <span>{item.label}</span>
                        <span className="font-mono">{item.pct}%</span>
                      </div>
                      <div className="w-full bg-zinc-100 h-2.5 rounded-full overflow-hidden">
                        <div
                          className={`bg-gradient-to-r ${item.color} h-full rounded-full transition-all duration-700`}
                          style={{ width: `${item.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Real-Time System Audit Log Stream */}
              <div className="card p-6 space-y-4 animate-fadeIn delay-5">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
                  <div className="flex items-center space-x-2">
                    <History className="h-4 w-4 text-purple-600" />
                    <h3 className="font-bold text-sm text-zinc-900">System Activity Audit Log</h3>
                  </div>
                  <span className="text-[11px] text-zinc-400 font-medium">Last 50 Actions</span>
                </div>

                <div className="max-h-[220px] overflow-y-auto space-y-2 pr-1">
                  {auditLogs.length === 0 ? (
                    <div className="py-8 text-center text-zinc-400 text-xs font-medium">No audit entries logged yet.</div>
                  ) : (
                    auditLogs.map((log) => (
                      <div key={log.id} className="p-3 bg-zinc-50 rounded-xl space-y-1 text-xs border border-zinc-100/80">
                        <div className="flex justify-between items-center text-[11px]">
                          <span className="font-semibold text-zinc-900 flex items-center space-x-1">
                            <User className="h-3 w-3 text-zinc-400" />
                            <span>{log.userName} ({log.userRole})</span>
                          </span>
                          <span className="text-zinc-400 font-mono">{formatDate(log.createdAt)}</span>
                        </div>
                        <div className="font-semibold text-emerald-700 text-[10px] uppercase tracking-wide">
                          {log.action.replace(/_/g, " ")}
                        </div>
                        <div className="text-zinc-600 font-medium text-[11px] leading-relaxed">{log.details}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Quick Restock */}
      {confirmRestock && (
        <div className="fixed inset-0 overlay-glass flex items-center justify-center p-4 z-50">
          <div className="card max-w-sm w-full p-6 space-y-4 text-xs animate-slideUp">
            <div className="flex items-center space-x-2 text-zinc-900 font-bold text-sm">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              <span>Confirm Stock Restock</span>
            </div>
            <p className="text-zinc-600 font-medium leading-relaxed">
              Are you sure you want to add <strong className="text-emerald-700">+{confirmRestock.delta} {confirmRestock.product.unit}s</strong> to{" "}
              <strong className="text-zinc-900">{confirmRestock.product.name}</strong>?
            </p>
            <div className="flex space-x-3 pt-2">
              <button
                onClick={handleExecuteRestock}
                className="flex-1 py-2.5 gradient-primary text-white rounded-xl font-bold shadow-md glow-primary"
              >
                Confirm Restock
              </button>
              <button
                onClick={() => setConfirmRestock(null)}
                className="px-4 py-2.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl font-semibold transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
