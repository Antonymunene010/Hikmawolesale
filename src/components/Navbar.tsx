"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Store, ShoppingCart, Warehouse, Truck, Users, Package, BarChart3, LogOut, Phone, Receipt } from "lucide-react";

interface NavbarProps {
  user: {
    name: string;
    email: string;
    role: "ADMIN" | "COUNTER" | "STORE" | "DELIVERY";
  };
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ user, activeTab, setActiveTab }) => {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const navItems = [
    { id: "pos", label: "Counter POS", icon: ShoppingCart, roles: ["ADMIN", "COUNTER"] },
    { id: "store", label: "Store Queue", icon: Warehouse, roles: ["ADMIN", "STORE"] },
    { id: "delivery", label: "Deliveries", icon: Truck, roles: ["ADMIN", "DELIVERY"] },
    { id: "credit", label: "Credit Accounts", icon: Users, roles: ["ADMIN", "COUNTER"] },
    { id: "transactions", label: "Transactions", icon: Receipt, roles: ["ADMIN", "COUNTER"] },
    { id: "inventory", label: "Inventory", icon: Package, roles: ["ADMIN", "STORE"] },
    { id: "analytics", label: "Overview", icon: BarChart3, roles: ["ADMIN"] },
  ];

  const allowedNav = navItems.filter((item) => item.roles.includes(user.role));

  const roleStyles: Record<string, string> = {
    ADMIN: "bg-emerald-50 text-emerald-700 border-emerald-200/60",
    COUNTER: "bg-blue-50 text-blue-700 border-blue-200/60",
    STORE: "bg-amber-50 text-amber-700 border-amber-200/60",
    DELIVERY: "bg-purple-50 text-purple-700 border-purple-200/60",
  };

  return (
    <header className="bg-white/90 backdrop-blur-md border-b border-slate-100 sticky top-0 z-40 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Store Info */}
          <div className="flex items-center space-x-3">
            <div className="bg-slate-900 text-emerald-400 p-2.5 rounded-2xl shadow-sm">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-slate-900 tracking-tight text-base">Hikma Wholesalers</span>
                <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                  Lamu
                </span>
              </div>
              <div className="flex items-center text-xs text-slate-400 space-x-1 font-mono">
                <Phone className="h-3 w-3 text-emerald-600" />
                <span>0116261116</span>
              </div>
            </div>
          </div>

          {/* Active User Info & Logout */}
          <div className="flex items-center space-x-3">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold text-slate-900">{user.name}</div>
              <span
                className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${
                  roleStyles[user.role] || "bg-slate-100 text-slate-600"
                }`}
              >
                {user.role} STAFF
              </span>
            </div>

            <button
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-50 rounded-2xl transition-all flex items-center space-x-1 text-xs font-semibold"
              title="Sign out"
            >
              <LogOut className="h-4 w-4 text-rose-500" />
              <span className="hidden md:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation Pill Bar */}
        <div className="flex space-x-1 overflow-x-auto py-2 border-t border-slate-100">
          {allowedNav.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center space-x-2 px-4 py-2 text-xs font-bold rounded-2xl transition-all whitespace-nowrap ${
                  isActive
                    ? "bg-slate-900 text-white shadow-md shadow-slate-900/10"
                    : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? "text-emerald-400" : "text-slate-400"}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
