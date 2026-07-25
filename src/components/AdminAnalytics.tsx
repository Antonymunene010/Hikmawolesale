"use client";

import React, { useState, useEffect } from "react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { BarChart3, TrendingUp, DollarSign, Smartphone, CreditCard, AlertTriangle, Users, ShieldCheck, History, User, ShoppingCart, Package, ArrowRight, Sparkles, RefreshCw, Receipt } from "lucide-react";

interface Stats {
  totalRevenue: number;
  cashRevenue: number;
  mpesaRevenue: number;
  creditRevenue: number;
  totalOrdersCount: number;
  totalCustomersCount: number;
  lowStockCount: number;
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

interface Product {
  id: string;
  name: string;
  sku: string;
  stockQuantity: number;
  reorderLevel: number;
  unit: string;
  sellingPrice: number;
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

interface AdminAnalyticsProps {
  onNavigate?: (tab: string) => void;
}

export const AdminAnalytics: React.FC<AdminAnalyticsProps> = ({ onNavigate }) => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [staffPerformance, setStaffPerformance] = useState<StaffPerformance[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // Confirmation Modal state
  const [confirmRestock, setConfirmRestock] = useState<{ product: Product; delta: number } | null>(null);

  useEffect(() => {
    fetchAnalyticsData();
  }, []);

  const fetchAnalyticsData = async () => {
    setLoading(true);
    try {
      const [resOrders, resCust, resProd, resStaff, resAudit] = await Promise.all([
        fetch("/api/orders"),
        fetch("/api/customers"),
        fetch("/api/products"),
        fetch("/api/analytics/staff-performance"),
        fetch("/api/audit-logs?limit=50"),
      ]);

      const dataOrders = await resOrders.json();
      const dataCust = await resCust.json();
      const dataProd = await resProd.json();
      const dataStaff = await resStaff.json();
      const dataAudit = await resAudit.json();

      const orders = dataOrders.orders || [];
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
        .filter((o: any) => o.paymentMethod === "CREDIT")
        .reduce((sum: number, o: any) => sum + (o.totalAmount || 0), 0);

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

      setLowStockProducts(urgentLow);
      setStaffPerformance(dataStaff.staffPerformance || []);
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

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-6">
      {/* Clean White/Gray Header Card */}
      <div className="card p-6 space-y-5 animate-fadeIn border-l-4 border-emerald-600">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2 text-xs font-bold text-emerald-700 uppercase tracking-wider">
              <Sparkles className="h-4 w-4" />
              <span>Executive Command Center</span>
              <span>·</span>
              <span className="text-zinc-400 font-normal">Lamu Town</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-zinc-900 tracking-tight">{greeting}, Ahmed</h1>
            <p className="text-xs text-zinc-500 font-medium">Real-Time Wholesale Sales, Till Balances & Business Operations</p>
          </div>

          <button
            onClick={fetchAnalyticsData}
            className="px-3.5 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh Live Data</span>
          </button>
        </div>

        {/* Quick Action Buttons */}
        <div className="pt-4 border-t border-zinc-100">
          <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2">
            Quick Actions Shortcuts
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <button
              onClick={() => onNavigate?.("pos")}
              className="p-2.5 bg-zinc-50 hover:bg-emerald-50 text-zinc-800 hover:text-emerald-700 rounded-xl font-semibold text-xs transition-all flex items-center space-x-2 border border-zinc-100"
            >
              <ShoppingCart className="h-4 w-4 text-emerald-600" />
              <span>Launch POS</span>
            </button>

            <button
              onClick={() => onNavigate?.("credit")}
              className="p-2.5 bg-zinc-50 hover:bg-blue-50 text-zinc-800 hover:text-blue-700 rounded-xl font-semibold text-xs transition-all flex items-center space-x-2 border border-zinc-100"
            >
              <CreditCard className="h-4 w-4 text-blue-600" />
              <span>Credit Accounts</span>
            </button>

            <button
              onClick={() => onNavigate?.("inventory")}
              className="p-2.5 bg-zinc-50 hover:bg-amber-50 text-zinc-800 hover:text-amber-700 rounded-xl font-semibold text-xs transition-all flex items-center space-x-2 border border-zinc-100"
            >
              <Package className="h-4 w-4 text-amber-600" />
              <span>Inventory Stock</span>
            </button>

            <button
              onClick={() => onNavigate?.("staff")}
              className="p-2.5 bg-zinc-50 hover:bg-purple-50 text-zinc-800 hover:text-purple-700 rounded-xl font-semibold text-xs transition-all flex items-center space-x-2 border border-zinc-100"
            >
              <Users className="h-4 w-4 text-purple-600" />
              <span>Staff Accounts</span>
            </button>

            <button
              onClick={() => onNavigate?.("transactions")}
              className="p-2.5 bg-zinc-50 hover:bg-zinc-100 text-zinc-800 rounded-xl font-semibold text-xs transition-all flex items-center space-x-2 border border-zinc-100"
            >
              <Receipt className="h-4 w-4 text-zinc-600" />
              <span>Transactions</span>
            </button>
          </div>
        </div>
      </div>

      {loading || !stats ? (
        <div className="py-12 text-center text-zinc-400 font-medium text-sm">Loading command center dashboard...</div>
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

          {/* Staff Counter Till Performance Table */}
          <div className="card p-6 space-y-4 animate-fadeIn delay-3">
            <div className="flex justify-between items-center pb-3 border-b border-zinc-100">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                <h3 className="font-bold text-sm text-zinc-900">Staff Counter Till Performance & Sales Breakdown</h3>
              </div>
              <span className="text-xs font-semibold bg-zinc-100 text-zinc-600 px-3 py-1 rounded-full">
                {staffPerformance.length} Staff Members
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl" style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
              <table className="w-full text-left text-xs table-clean">
                <thead className="bg-zinc-50 text-zinc-500 font-semibold uppercase text-[10px] whitespace-nowrap">
                  <tr>
                    <th className="p-3.5">Staff Member</th>
                    <th className="p-3.5">Role</th>
                    <th className="p-3.5 text-center">Orders Handled</th>
                    <th className="p-3.5 text-right">Cash in Till</th>
                    <th className="p-3.5 text-right">M-Pesa STK</th>
                    <th className="p-3.5 text-right">Credit Issued</th>
                    <th className="p-3.5 text-right font-bold">Total Sales</th>
                    <th className="p-3.5 text-right">Last Active</th>
                  </tr>
                </thead>
                <tbody className="font-medium">
                  {staffPerformance.map((st) => (
                    <tr key={st.staffId}>
                      <td className="p-3.5 font-bold text-zinc-900">
                        {st.staffName}
                        <div className="text-[11px] text-zinc-400 font-normal">{st.staffEmail}</div>
                      </td>
                      <td className="p-3.5">
                        <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-700 uppercase">
                          {st.staffRole}
                        </span>
                      </td>
                      <td className="p-3.5 text-center font-mono font-bold">{st.ordersCount}</td>
                      <td className="p-3.5 text-right font-mono text-emerald-600 font-bold">
                        {formatCurrency(st.totalCashCollected)}
                      </td>
                      <td className="p-3.5 text-right font-mono text-purple-700 font-bold">
                        {formatCurrency(st.totalMpesaCollected)}
                      </td>
                      <td className="p-3.5 text-right font-mono text-amber-600 font-semibold">
                        {formatCurrency(st.totalCreditIssued)}
                      </td>
                      <td className="p-3.5 text-right font-mono font-extrabold text-zinc-900 text-sm">
                        {formatCurrency(st.totalSales)}
                      </td>
                      <td className="p-3.5 text-right text-zinc-400 font-mono text-[11px]">
                        {st.lastOrderAt ? formatDate(st.lastOrderAt) : "No orders yet"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Revenue Breakdown & System Audit Logs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="card p-6 space-y-5 animate-fadeIn delay-4">
              <h3 className="font-bold text-sm text-zinc-900 pb-3 border-b border-zinc-100">
                Revenue by Payment Method
              </h3>

              <div className="space-y-5">
                {revenueBreakdown.map((item) => (
                  <div key={item.label}>
                    <div className="flex justify-between text-xs font-semibold text-zinc-700 mb-2">
                      <span>{item.label}</span>
                      <span className="font-mono">{item.pct}%</span>
                    </div>
                    <div className="w-full bg-zinc-100 h-3 rounded-full overflow-hidden">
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
            <div className="card p-6 space-y-4 animate-fadeIn delay-4">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
                <div className="flex items-center space-x-2">
                  <History className="h-4 w-4 text-purple-600" />
                  <h3 className="font-bold text-sm text-zinc-900">System Activity Audit Log</h3>
                </div>
                <span className="text-[11px] text-zinc-400 font-medium">Last 50 Actions</span>
              </div>

              <div className="max-h-[300px] overflow-y-auto space-y-2.5 pr-1">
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
