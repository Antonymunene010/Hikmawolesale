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
import { StaffManagement } from "./StaffManagement";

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
  // ADMIN lands directly on Executive Command Center ("overview")
  const defaultTab =
    user.role === "ADMIN"
      ? "overview"
      : user.role === "STORE"
      ? "store"
      : user.role === "DELIVERY"
      ? "delivery"
      : "pos";

  const [activeTab, setActiveTab] = useState(defaultTab);

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Navbar user={user} activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex-1 py-6 animate-fadeIn" key={activeTab}>
        {activeTab === "pos" && <CounterPOS />}
        {activeTab === "store" && <StoreQueue />}
        {activeTab === "delivery" && <DeliveryQueue />}
        {activeTab === "credit" && <CreditManagement />}
        {activeTab === "inventory" && <AdminProducts />}
        {activeTab === "staff" && <StaffManagement />}
        {activeTab === "overview" && <AdminAnalytics onNavigate={(tab) => setActiveTab(tab)} />}
        {activeTab === "transactions" && <TransactionHistory userId={user.id} userRole={user.role} />}
      </main>

      <footer className="text-zinc-400 text-xs py-4 text-center no-print">
        <div className="max-w-7xl mx-auto px-4 flex justify-between items-center">
          <div className="font-medium">Hikma Wholesalers · Lamu Town</div>
          <div>
            Need help? <span className="text-emerald-600 font-semibold">0116261116</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
