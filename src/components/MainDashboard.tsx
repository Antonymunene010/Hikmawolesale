"use client";

import React, { useState } from "react";
import { Sidebar } from "./Sidebar";
import { Navbar } from "./Navbar";
import { CounterPOS } from "./CounterPOS";
import { StoreQueue } from "./StoreQueue";
import { DeliveryQueue } from "./DeliveryQueue";
import { CreditManagement } from "./CreditManagement";
import { AdminProducts } from "./AdminProducts";
import { AdminAnalytics } from "./AdminAnalytics";
import { TransactionHistory } from "./TransactionHistory";
import { StaffManagement } from "./StaffManagement";
import { SalesRefundsManagement } from "./SalesRefundsManagement";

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
    user.role === "ADMIN"
      ? "overview"
      : user.role === "STORE"
      ? "store"
      : user.role === "DELIVERY"
      ? "delivery"
      : "pos";

  const [activeTab, setActiveTab] = useState(defaultTab);
  const [isOpenMobileMenu, setIsOpenMobileMenu] = useState(false);

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">
      {/* Sidebar Layout Shell */}
      <Sidebar
        user={user}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isOpenMobile={isOpenMobileMenu}
        setIsOpenMobile={setIsOpenMobileMenu}
      />

      {/* Main Content Wrap (Padded left on desktop for Sidebar) */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen transition-all">
        {/* Top Header */}
        <Navbar
          user={user}
          activeTab={activeTab}
          onOpenMobileMenu={() => setIsOpenMobileMenu(true)}
        />

        {/* Dynamic Component View */}
        <main className="flex-1 py-6 animate-fadeIn" key={activeTab}>
          {activeTab === "pos" && <CounterPOS />}
          {activeTab === "store" && <StoreQueue />}
          {activeTab === "delivery" && <DeliveryQueue />}
          {activeTab === "credit" && <CreditManagement />}
          {activeTab === "inventory" && <AdminProducts />}
          {activeTab === "staff" && <StaffManagement />}
          {activeTab === "refunds" && <SalesRefundsManagement />}
          {activeTab === "overview" && <AdminAnalytics onNavigate={(tab) => setActiveTab(tab)} />}
          {activeTab === "transactions" && <TransactionHistory userId={user.id} userRole={user.role} />}
        </main>

        <footer className="text-zinc-400 text-xs py-4 text-center border-t border-zinc-100 no-print">
          <div className="max-w-7xl mx-auto px-4 flex justify-between items-center">
            <div className="font-medium">Hikma Wholesalers · Lamu Town</div>
            <div>
              Support: <span className="text-emerald-600 font-semibold">0116261116</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};
