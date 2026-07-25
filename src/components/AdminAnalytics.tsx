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

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-6">
      {/* Header Banner */}
      <div className="bg-white p-5 rounded-3xl border border-slate-100 soft-shadow flex justify-between items-center">
        <div className="flex items-center space-x-3.5">
          <div className="bg-slate-900 text-emerald-400 p-3 rounded-2xl shadow-sm">
            <BarChart3 className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Executive Analytics</h2>
            <p className="text-xs text-slate-400 font-medium">Sales Channels, Revenue & Operational Metrics</p>
          </div>
        </div>
      </div>

      {loading || !stats ? (
        <div className="py-12 text-center text-slate-400 font-medium text-sm">Loading analytics...</div>
      ) : (
        <div className="space-y-6">
          {/* Key Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white p-5 rounded-3xl border border-slate-100 soft-shadow space-y-2">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[10px] font-bold uppercase tracking-wider">Total Sales Revenue</span>
                <TrendingUp className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-black text-slate-900 font-mono">
                {formatCurrency(stats.totalRevenue)}
              </div>
              <div className="text-xs text-slate-400 font-medium">{stats.totalOrdersCount} Total Orders</div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-100 soft-shadow space-y-2">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[10px] font-bold uppercase tracking-wider">Cash Payments</span>
                <DollarSign className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-black text-emerald-600 font-mono">
                {formatCurrency(stats.cashRevenue)}
              </div>
              <div className="text-xs text-slate-400 font-medium">Counter Cash</div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-100 soft-shadow space-y-2">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[10px] font-bold uppercase tracking-wider">M-Pesa STK Revenue</span>
                <Smartphone className="h-4 w-4 text-purple-600" />
              </div>
              <div className="text-2xl font-black text-purple-700 font-mono">
                {formatCurrency(stats.mpesaRevenue)}
              </div>
              <div className="text-xs text-slate-400 font-medium">Direct Daraja Settlements</div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-100 soft-shadow space-y-2">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[10px] font-bold uppercase tracking-wider">Credit Sales</span>
                <CreditCard className="h-4 w-4 text-amber-600" />
              </div>
              <div className="text-2xl font-black text-amber-600 font-mono">
                {formatCurrency(stats.creditRevenue)}
              </div>
              <div className="text-xs text-slate-400 font-medium">Customer Credit Balance</div>
            </div>
          </div>

          {/* Revenue Method Progress Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-100 soft-shadow space-y-4">
              <h3 className="font-extrabold text-sm text-slate-900 border-b border-slate-100 pb-3">
                Revenue Payment Method Breakdown
              </h3>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
                    <span>Cash</span>
                    <span className="font-mono">
                      {stats.totalRevenue ? Math.round((stats.cashRevenue / stats.totalRevenue) * 100) : 0}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${stats.totalRevenue ? (stats.cashRevenue / stats.totalRevenue) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
                    <span>M-Pesa STK Push</span>
                    <span className="font-mono">
                      {stats.totalRevenue ? Math.round((stats.mpesaRevenue / stats.totalRevenue) * 100) : 0}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-purple-600 h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${stats.totalRevenue ? (stats.mpesaRevenue / stats.totalRevenue) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
                    <span>Customer Credit</span>
                    <span className="font-mono">
                      {stats.totalRevenue ? Math.round((stats.creditRevenue / stats.totalRevenue) * 100) : 0}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-amber-600 h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${stats.totalRevenue ? (stats.creditRevenue / stats.totalRevenue) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-100 soft-shadow space-y-4">
              <h3 className="font-extrabold text-sm text-slate-900 border-b border-slate-100 pb-3">
                Operational Highlights
              </h3>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-2xl text-center space-y-1">
                  <Users className="h-5 w-5 text-slate-500 mx-auto" />
                  <div className="text-xl font-black text-slate-900 font-mono">{stats.totalCustomersCount}</div>
                  <div className="text-xs text-slate-400 font-bold">Active Customers</div>
                </div>

                <div className="p-4 bg-rose-50/70 border border-rose-100/80 rounded-2xl text-center space-y-1">
                  <AlertTriangle className="h-5 w-5 text-rose-600 mx-auto" />
                  <div className="text-xl font-black text-rose-700 font-mono">{stats.lowStockCount}</div>
                  <div className="text-xs text-rose-700 font-bold">Low Stock Alerts</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
