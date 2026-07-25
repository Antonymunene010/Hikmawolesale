"use client";

import React, { useState, useEffect } from "react";
import { formatCurrency } from "@/lib/utils";
import { BarChart3, TrendingUp, DollarSign, Smartphone, CreditCard, AlertTriangle, Users } from "lucide-react";

interface Stats {
  totalRevenue: number;
  cashRevenue: number;
  mpesaRevenue: number;
  creditRevenue: number;
  totalOrdersCount: number;
  totalCustomersCount: number;
  lowStockCount: number;
}

export const AdminAnalytics: React.FC = () => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const [resOrders, resCust, resProd] = await Promise.all([
        fetch("/api/orders"),
        fetch("/api/customers"),
        fetch("/api/products"),
      ]);

      const dataOrders = await resOrders.json();
      const dataCust = await resCust.json();
      const dataProd = await resProd.json();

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
    } catch (err) {
      console.error("Fetch stats error:", err);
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
            <h2 className="text-base font-bold text-zinc-900">Analytics Overview</h2>
            <p className="text-xs text-zinc-400 font-medium">Sales, Revenue & Operations</p>
          </div>
        </div>
      </div>

      {loading || !stats ? (
        <div className="py-12 text-center text-zinc-400 font-medium text-sm">Loading analytics...</div>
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

          {/* Revenue Breakdown & Operational Highlights */}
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

            <div className="card p-6 space-y-5 animate-fadeIn delay-5">
              <h3 className="font-bold text-sm text-zinc-900 pb-3 border-b border-zinc-100">
                Operational Highlights
              </h3>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-5 bg-zinc-50 rounded-xl text-center space-y-2">
                  <div className="inline-flex p-2.5 bg-blue-50 rounded-lg">
                    <Users className="h-5 w-5 text-blue-600" />
                  </div>
                  <div className="text-xl font-extrabold text-zinc-900 font-mono">{stats.totalCustomersCount}</div>
                  <div className="text-xs text-zinc-400 font-semibold">Active Customers</div>
                </div>

                <div className="p-5 bg-red-50/60 rounded-xl text-center space-y-2">
                  <div className="inline-flex p-2.5 bg-red-100 rounded-lg">
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                  </div>
                  <div className="text-xl font-extrabold text-red-600 font-mono">{stats.lowStockCount}</div>
                  <div className="text-xs text-red-600 font-semibold">Low Stock Alerts</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
