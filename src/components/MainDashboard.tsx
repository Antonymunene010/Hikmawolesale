"use client";

import React, { useState } from "react";
import { Navbar } from "./Navbar";
import { CounterPOS } from "./CounterPOS";
import { StoreQueue } from "./StoreQueue";
import { DeliveryQueue } from "./DeliveryQueue";
import { CreditManagement } from "./CreditManagement";
import { AdminProducts } from "./AdminProducts";
import { AdminAnalytics } from "./AdminAnalytics";
import { TransactionHistory } from "./TransactionHistory";

interface MainDashboardProps {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
    role: "ADMIN" | "COUNTER" | "STORE" | "DELIVERY";
  };
}

export const MainDashboard: React.FC<MainDashboardProps> = ({ user }) => {
  const defaultTab =
    user.role === "STORE"
      ? "store"
      : user.role === "DELIVERY"
      ? "delivery"
      : "pos";

  const [activeTab, setActiveTab] = useState(defaultTab);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <Navbar user={user} activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex-1 py-4">
        {activeTab === "pos" && <CounterPOS />}
        {activeTab === "store" && <StoreQueue />}
        {activeTab === "delivery" && <DeliveryQueue />}
        {activeTab === "credit" && <CreditManagement />}
        {activeTab === "inventory" && <AdminProducts />}
        {activeTab === "analytics" && <AdminAnalytics />}
        {activeTab === "transactions" && <TransactionHistory userId={user.id} userRole={user.role} />}
      </main>

      <footer className="bg-slate-900 text-slate-400 text-xs py-3 text-center border-t border-slate-800 no-print">
        <div className="max-w-7xl mx-auto px-4 flex justify-between items-center">
          <div>Hikma Wholesalers System • Lamu Town</div>
          <div>Need Assistance? Call: <strong className="text-emerald-400">0116261116</strong></div>
        </div>
      </footer>
    </div>
  );
};
