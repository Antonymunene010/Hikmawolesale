"use client";

import React, { useState, useEffect } from "react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { BarChart3, TrendingUp, DollarSign, Smartphone, CreditCard, AlertTriangle, Users, ShieldCheck, History, User } from "lucide-react";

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

interface AuditEntry {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  action: string;
  details: string;
  createdAt: string;
}

export const AdminAnalytics: React.FC = () => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [staffPerformance, setStaffPerformance] = useState<StaffPerformance[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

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
      const products = dataProd.products || [];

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

      const lowStock = products.filter((p: any) => p.stockQuantity <= p.reorderLevel).length;

      setStats({
        totalRevenue: totalRev,
        cashRevenue: cashRev,
        mpesaRevenue: mpesaRev,
        creditRevenue: creditRev,
        totalOrdersCount: orders.length,
        totalCustomersCount: customers.length,
        lowStockCount: lowStock,
      });

      setStaffPerformance(dataStaff.staffPerformance || []);
      setAuditLogs(dataAudit.logs || []);
    } catch (err) {
      console.error("Fetch analytics error:", err);
    } finally {
      setLoading(false);
    }
  };

  const statCards = stats
    ? [
        { label: "Total Sales Revenue", value: formatCurrency(stats.totalRevenue), sub: `${stats.totalOrdersCount} Total Orders`, icon: TrendingUp, iconColor: "text-emerald-600", iconBg: "bg-emerald-50" },
        { label: "Cash Payments", value: formatCurrency(stats.cashRevenue), sub: "Counter Cash", icon: DollarSign, iconColor: "text-emerald-600", iconBg: "bg-emerald-50" },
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

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-6">
      {/* Header Banner */}
      <div className="card p-5 flex justify-between items-center animate-fadeIn">
        <div className="flex items-center space-x-3.5">
          <div className="gradient-primary text-white p-3 rounded-xl shadow-sm">
            <BarChart3 className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-zinc-900">Executive & Audit Dashboard</h2>
            <p className="text-xs text-zinc-400 font-medium">Sales Channels, Staff Till Accountability & Audit Trail</p>
          </div>
        </div>
      </div>

      {loading || !stats ? (
        <div className="py-12 text-center text-zinc-400 font-medium text-sm">Loading executive & audit dashboard...</div>
      ) : (
        <div className="space-y-6">
          {/* Key Stat Cards */}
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

          {/* Staff Counter Till Performance & Audit Section */}
          <div className="card p-6 space-y-4 animate-fadeIn delay-4">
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
            <div className="card p-6 space-y-5 animate-fadeIn delay-5">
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
            <div className="card p-6 space-y-4 animate-fadeIn delay-5">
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
    </div>
  );
};
