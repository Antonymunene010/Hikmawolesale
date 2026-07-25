"use client";

import React from "react";
import { Menu, Store, Bell } from "lucide-react";

interface NavbarProps {
  user: {
    name: string;
    email: string;
    role: "ADMIN" | "COUNTER" | "STORE" | "DELIVERY";
  };
  activeTab: string;
  onOpenMobileMenu: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ user, activeTab, onOpenMobileMenu }) => {
  const tabTitles: Record<string, string> = {
    overview: "Executive Command Center",
    pos: "Counter Point of Sale",
    store: "Store & Warehouse Pick Queue",
    delivery: "Delivery Dispatch & Routes",
    credit: "Customer Credit Accounts",
    transactions: "Sales & Transactions History",
    inventory: "Inventory & Stock Control",
    staff: "Staff Account Management",
  };

  const title = tabTitles[activeTab] || "Hikma Wholesalers";

  return (
    <header className="bg-white/95 backdrop-blur-md sticky top-0 z-20 border-b border-zinc-100 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left: Mobile Hamburger & Current Page Title */}
          <div className="flex items-center space-x-3">
            <button
              onClick={onOpenMobileMenu}
              className="lg:hidden p-2 text-zinc-600 hover:text-zinc-900 rounded-xl hover:bg-zinc-100 transition-colors"
              title="Open Menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center space-x-2">
              <div className="lg:hidden p-2 gradient-primary text-white rounded-xl shadow-xs">
                <Store className="h-4 w-4" />
              </div>
              <div>
                <h1 className="font-extrabold text-zinc-900 text-sm sm:text-base tracking-tight">{title}</h1>
                <div className="text-[11px] text-zinc-400 font-medium hidden sm:block">Hikma Wholesalers · Lamu Town</div>
              </div>
            </div>
          </div>

          {/* Right: Quick Info / User Badge */}
          <div className="flex items-center space-x-3">
            <div className="hidden sm:flex items-center space-x-2 bg-zinc-50 px-3 py-1.5 rounded-xl text-xs font-semibold text-zinc-600 border border-zinc-100">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>System Live</span>
            </div>

            <div className="text-right text-xs">
              <div className="font-bold text-zinc-900 text-xs hidden sm:block">{user.name}</div>
              <span className="text-[10px] uppercase font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full inline-block">
                {user.role}
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
