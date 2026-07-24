"use client";

import React from "react";
import { useRouter, usePathname } from "next/navigation";
import { Store, ShoppingCart, Warehouse, Truck, Users, Package, BarChart3, LogOut, Phone } from "lucide-react";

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
    { id: "credit", label: "Credit & Accounts", icon: Users, roles: ["ADMIN", "COUNTER"] },
    { id: "inventory", label: "Inventory", icon: Package, roles: ["ADMIN", "STORE"] },
    { id: "analytics", label: "Admin Overview", icon: BarChart3, roles: ["ADMIN"] },
  ];

  const allowedNav = navItems.filter((item) => item.roles.includes(user.role));

  const roleColors: Record<string, string> = {
    ADMIN: "bg-emerald-800 text-emerald-100 border-emerald-700",
    COUNTER: "bg-blue-800 text-blue-100 border-blue-700",
    STORE: "bg-amber-800 text-amber-100 border-amber-700",
    DELIVERY: "bg-purple-800 text-purple-100 border-purple-700",
  };

  return (
    <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-40 shadow-sm no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Phone */}
          <div className="flex items-center space-x-3">
            <div className="bg-emerald-600 p-2 rounded-lg text-white font-bold">
              <Store className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-lg tracking-tight text-white">HIKMA WHOLESALERS</span>
                <span className="text-xs bg-slate-800 text-emerald-400 px-2 py-0.5 rounded font-mono border border-slate-700">
                  LAMU
                </span>
              </div>
              <div className="flex items-center text-xs text-slate-400 space-x-1">
                <Phone className="h-3 w-3 text-emerald-400" />
                <span>0116261116</span>
              </div>
            </div>
          </div>

          {/* User Profile & Logout */}
          <div className="flex items-center space-x-4">
            <div className="text-right hidden sm:block">
              <div className="text-sm font-medium text-slate-200">{user.name}</div>
              <span
                className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${
                  roleColors[user.role] || "bg-slate-800 text-slate-200"
                }`}
              >
                {user.role} STAFF
              </span>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors flex items-center space-x-1 text-sm font-medium"
              title="Sign out"
            >
              <LogOut className="h-4 w-4 text-red-400" />
              <span className="hidden md:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex space-x-1 overflow-x-auto pb-1 border-t border-slate-800 pt-1">
          {allowedNav.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center space-x-2 px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                  isActive
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
