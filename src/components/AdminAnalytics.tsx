"use client";

import React, { useState, useEffect } from "react";
import { formatCurrency } from "@/lib/utils";
import { BarChart3, TrendingUp, DollarSign, Smartphone, CreditCard, AlertTriangle, ShoppingBag, Users } from "lucide-react";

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
    } fontally: {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 text-white p-4 rounded-lg flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <div className="bg-emerald-600 p-2 rounded-lg text-white">
            <BarChart3 className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold">HIKMA WHOLESALERS EXECUTIVE ANALYTICS</h2>
            <p className="text-xs text-slate-300">Sales Overview, Revenue Channels & Credit Risk Monitor</p>
          </div>
        </div>
      </div>

      {loading || !stats ? (
        <div className="py-12 text-center text-slate-500 font-medium">Loading analytics dashboard...</div>
      ) : (
        <div className="space-y-6">
          {/* Key Stat Tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold uppercase">TOTAL SALES REVENUE</span>
                <TrendingUp className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 font-mono">
                {formatCurrency(stats.totalRevenue)}
              </div>
              <div className="text-xs text-slate-500 font-semibold">{stats.totalOrdersCount} Total Orders</div>
            </div>

            <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold uppercase">CASH PAYMENTS</span>
                <DollarSign className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-emerald-600 font-mono">
                {formatCurrency(stats.cashRevenue)}
              </div>
              <div className="text-xs text-slate-500 font-semibold">Immediate Counter Cash</div>
            </div>

            <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold uppercase">M-PESA STK REVENUE</span>
                <Smartphone className="h-4 w-4 text-purple-600" />
              </div>
              <div className="text-2xl font-bold text-purple-700 font-mono">
                {formatCurrency(stats.mpesaRevenue)}
              </div>
              <div className="text-xs text-slate-500 font-semibold">Direct Daraja Settlements</div>
            </div>

            <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold uppercase">CREDIT SALES</span>
                <CreditCard className="h-4 w-4 text-amber-600" />
              </div>
              <div className="text-2xl font-bold text-amber-600 font-mono">
                {formatCurrency(stats.creditRevenue)}
              </div>
              <div className="text-xs text-slate-500 font-semibold">Outstanding Customer Balance</div>
            </div>
          </div>

          {/* Secondary Breakdown Rows */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-sm text-slate-900 border-b pb-2">REVENUE PAYMENT METHOD BREAKDOWN</h3>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>Cash</span>
                    <span>
                      {stats.totalRevenue ? Math.round((stats.cashRevenue / stats.totalRevenue) * 100) : 0}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-600 h-full rounded-full"
                      style={{
                        width: `${stats.totalRevenue ? (stats.cashRevenue / stats.totalRevenue) * 100 : 0}%`,
                      }}
                    ></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>M-Pesa STK Push</span>
                    <span>
                      {stats.totalRevenue ? Math.round((stats.mpesaRevenue / stats.totalRevenue) * 100) : 0}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-purple-600 h-full rounded-full"
                      style={{
                        width: `${stats.totalRevenue ? (stats.mpesaRevenue / stats.totalRevenue) * 100 : 0}%`,
                      }}
                    ></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>Customer Credit</span>
                    <span>
                      {stats.totalRevenue ? Math.round((stats.creditRevenue / stats.totalRevenue) * 100) : 0}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-amber-600 h-full rounded-full"
                      style={{
                        width: `${stats.totalRevenue ? (stats.creditRevenue / stats.totalRevenue) * 100 : 0}%`,
                      }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-sm text-slate-900 border-b pb-2">OPERATIONAL METRICS</h3>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 border rounded text-center space-y-1">
                  <Users className="h-5 w-5 text-slate-600 mx-auto" />
                  <div className="text-xl font-bold text-slate-900">{stats.totalCustomersCount}</div>
                  <div className="text-xs text-slate-500 font-semibold">Active Customers</div>
                </div>

                <div className="p-4 bg-red-50 border border-red-200 rounded text-center space-y-1">
                  <AlertTriangle className="h-5 w-5 text-red-600 mx-auto" />
                  <div className="text-xl font-bold text-red-700">{stats.lowStockCount}</div>
                  <div className="text-xs text-red-800 font-semibold">Low Stock Products</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
