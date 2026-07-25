"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Store, ShoppingCart, Warehouse, Truck, Users, Package, BarChart3, LogOut, Receipt, ShieldCheck, LayoutDashboard } from "lucide-react";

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
    { id: "overview", label: user.role === "ADMIN" ? "Command Center" : "Overview", icon: LayoutDashboard, roles: ["ADMIN"] },
    { id: "pos", label: "Counter POS", icon: ShoppingCart, roles: ["ADMIN", "COUNTER"] },
    { id: "store", label: "Store Queue", icon: Warehouse, roles: ["ADMIN", "STORE"] },
    { id: "delivery", label: "Deliveries", icon: Truck, roles: ["ADMIN", "DELIVERY"] },
    { id: "credit", label: "Credit Accounts", icon: Users, roles: ["ADMIN", "COUNTER"] },
    { id: "transactions", label: "Transactions", icon: Receipt, roles: ["ADMIN", "COUNTER"] },
    { id: "inventory", label: "Inventory", icon: Package, roles: ["ADMIN", "STORE"] },
    { id: "staff", label: "Staff Accounts", icon: ShieldCheck, roles: ["ADMIN"] },
  ];

  const allowedNav = navItems.filter((item) => item.roles.includes(user.role));

  const roleConfig: Record<string, { bg: string; text: string }> = {
    ADMIN: { bg: "bg-emerald-50", text: "text-emerald-700" },
    COUNTER: { bg: "bg-blue-50", text: "text-blue-700" },
    STORE: { bg: "bg-amber-50", text: "text-amber-700" },
    DELIVERY: { bg: "bg-purple-50", text: "text-purple-700" },
  };

  const role = roleConfig[user.role] || { bg: "bg-zinc-100", text: "text-zinc-600" };

  // Get user initials for avatar
  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <header className="bg-white/95 backdrop-blur-md sticky top-0 z-40 no-print" style={{ boxShadow: "0 1px 8px rgba(0,0,0,0.04)" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand */}
          <div className="flex items-center space-x-3">
            <div className="gradient-primary text-white p-2.5 rounded-xl shadow-sm">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <span className="font-extrabold text-zinc-900 tracking-tight text-[15px]">Hikma Wholesalers</span>
              <div className="text-[11px] text-zinc-400 font-medium">Lamu Town</div>
            </div>
          </div>

          {/* User Info & Logout */}
          <div className="flex items-center space-x-3">
            <div className="hidden sm:flex items-center space-x-3">
              <div className="text-right">
                <div className="text-xs font-semibold text-zinc-800">{user.name}</div>
                <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${role.bg} ${role.text}`}>
                  {user.role}
                </span>
              </div>
              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold ${role.bg} ${role.text}`}>
                {initials}
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex space-x-1 overflow-x-auto pb-3 -mt-1">
          {allowedNav.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center space-x-2 px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
                  isActive
                    ? "gradient-primary text-white shadow-md glow-primary"
                    : "text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800"
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? "text-white" : "text-zinc-400"}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
