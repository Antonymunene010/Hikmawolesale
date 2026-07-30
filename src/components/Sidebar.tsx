"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Store, ShoppingCart, Warehouse, Truck, Users, Package, BarChart3, LogOut, Receipt, ShieldCheck, LayoutDashboard, RotateCcw, X } from "lucide-react";

interface SidebarProps {
  user: {
    name: string;
    email: string;
    role: "ADMIN" | "COUNTER" | "STORE" | "DELIVERY";
  };
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isOpenMobile: boolean;
  setIsOpenMobile: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  user,
  activeTab,
  setActiveTab,
  isOpenMobile,
  setIsOpenMobile,
}) => {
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
    { id: "delivery", label: "Riders & Deliveries", icon: Truck, roles: ["ADMIN", "COUNTER", "STORE", "DELIVERY"] },
    { id: "refunds", label: "Sales Refunds", icon: RotateCcw, roles: ["ADMIN"] },
    { id: "credit", label: "Credit Accounts", icon: Users, roles: ["ADMIN", "COUNTER"] },
    { id: "transactions", label: "Transactions", icon: Receipt, roles: ["ADMIN", "COUNTER"] },
    { id: "inventory", label: "Inventory", icon: Package, roles: ["ADMIN", "STORE"] },
    { id: "staff", label: "Staff Accounts", icon: ShieldCheck, roles: ["ADMIN"] },
  ];

  const allowedNav = navItems.filter((item) => item.roles.includes(user.role));

  const roleConfig: Record<string, { bg: string; text: string }> = {
    ADMIN: { bg: "bg-emerald-50 text-emerald-700 font-bold", text: "ADMIN" },
    COUNTER: { bg: "bg-blue-50 text-blue-700 font-bold", text: "COUNTER" },
    STORE: { bg: "bg-amber-50 text-amber-700 font-bold", text: "STORE" },
    DELIVERY: { bg: "bg-purple-50 text-purple-700 font-bold", text: "DELIVERY" },
  };

  const roleInfo = roleConfig[user.role] || { bg: "bg-zinc-100 text-zinc-600", text: user.role };

  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-zinc-100 no-print">
      {/* Brand Header */}
      <div className="p-5 flex items-center justify-between border-b border-zinc-100">
        <div className="flex items-center space-x-3">
          <div className="gradient-primary text-white p-2.5 rounded-xl shadow-sm glow-primary">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <span className="font-extrabold text-zinc-900 tracking-tight text-base block">Hikma Wholesalers</span>
            <span className="text-[11px] text-zinc-400 font-medium">Lamu Town</span>
          </div>
        </div>

        {/* Close Button on Mobile */}
        <button
          onClick={() => setIsOpenMobile(false)}
          className="lg:hidden p-2 text-zinc-400 hover:text-zinc-600 rounded-lg hover:bg-zinc-100 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Items List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-1.5">
        <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 px-3 mb-2">
          System Menu
        </div>
        {allowedNav.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setIsOpenMobile(false);
              }}
              className={`w-full flex items-center space-x-3 px-3.5 py-3 text-xs font-semibold rounded-xl transition-all ${
                isActive
                  ? "gradient-primary text-white shadow-md glow-primary font-bold"
                  : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${isActive ? "text-white" : "text-zinc-400"}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* User Profile & Logout */}
      <div className="p-4 border-t border-zinc-100 bg-zinc-50/50 space-y-3">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-full gradient-primary text-white flex items-center justify-center text-xs font-extrabold shrink-0 shadow-sm">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-bold text-zinc-900 truncate">{user.name}</div>
            <span className={`text-[9px] uppercase px-2 py-0.5 rounded-full inline-block mt-0.5 ${roleInfo.bg}`}>
              {roleInfo.text}
            </span>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="w-full py-2.5 px-3 bg-white hover:bg-red-50 text-zinc-600 hover:text-red-600 border border-zinc-200/80 hover:border-red-200 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 transition-all shadow-2xs"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (Fixed left) */}
      <aside className="hidden lg:block w-64 fixed inset-y-0 left-0 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Backdrop & Drawer */}
      {isOpenMobile && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          {/* Backdrop overlay */}
          <div
            className="fixed inset-0 bg-zinc-950/40 backdrop-blur-xs transition-opacity animate-fadeIn"
            onClick={() => setIsOpenMobile(false)}
          />

          {/* Slide-out Panel */}
          <div className="relative w-4/5 max-w-xs h-full animate-slideUp z-10">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
