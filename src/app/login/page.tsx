"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Store, ArrowRight, Eye, EyeOff, Shield, ShoppingCart, Warehouse, Truck } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed");

      router.push("/");
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fillQuickLogin = (quickEmail: string) => {
    setEmail(quickEmail);
    setPassword("password123");
  };

  const quickLogins = [
    { email: "admin@hikma.com", name: "Ahmed", role: "Owner", icon: Shield, color: "text-emerald-600 bg-emerald-50" },
    { email: "counter@hikma.com", name: "Fatuma", role: "Counter", icon: ShoppingCart, color: "text-blue-600 bg-blue-50" },
    { email: "store@hikma.com", name: "Hassan", role: "Store", icon: Warehouse, color: "text-amber-600 bg-amber-50" },
    { email: "delivery@hikma.com", name: "Omar", role: "Delivery", icon: Truck, color: "text-purple-600 bg-purple-50" },
  ];

  return (
    <div className="min-h-screen bg-white flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden">
      {/* Decorative gradient blobs */}
      <div className="fixed top-0 right-0 w-[600px] h-[600px] bg-emerald-100/40 rounded-full blur-[120px] animate-pulse-glow pointer-events-none" />
      <div className="fixed bottom-0 left-0 w-[500px] h-[500px] bg-blue-50/50 rounded-full blur-[100px] animate-pulse-glow pointer-events-none" style={{ animationDelay: "2s" }} />

      <div className="relative max-w-md w-full card p-8 sm:p-10 space-y-7 animate-fadeIn">
        {/* Brand Header */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center gradient-primary text-white p-4 rounded-2xl shadow-lg glow-primary">
            <Store className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900">Hikma Wholesalers</h1>
            <p className="text-sm text-zinc-400 mt-1 font-medium">
              Lamu Town <span className="mx-1.5 text-zinc-300">·</span>
              <span className="text-emerald-600 font-semibold">0116261116</span>
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3.5 bg-red-50 text-red-600 text-sm font-medium rounded-xl text-center animate-fadeIn">
            {error}
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-zinc-600 block">Email</label>
            <input
              type="email"
              required
              placeholder="staff@hikma.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 input-clean text-sm font-medium text-zinc-900 placeholder:text-zinc-400"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-zinc-600 block">Password</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 pr-12 input-clean text-sm font-medium text-zinc-900 placeholder:text-zinc-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 transition-colors p-1.5 rounded-lg hover:bg-zinc-100"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3.5 rounded-xl font-semibold text-sm text-white transition-all flex items-center justify-center space-x-2 ${
              loading
                ? "bg-zinc-200 text-zinc-400 cursor-not-allowed"
                : "gradient-primary glow-primary hover:glow-primary-hover active:scale-[0.98]"
            }`}
          >
            <span>{loading ? "Signing in..." : "Sign In"}</span>
            {!loading && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        {/* Quick Demo Sign In */}
        <div className="pt-5 space-y-3 border-t border-zinc-100">
          <div className="text-xs font-semibold text-zinc-400 text-center uppercase tracking-widest">
            Quick Staff Sign-In
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {quickLogins.map((q) => {
              const Icon = q.icon;
              return (
                <button
                  key={q.email}
                  onClick={() => fillQuickLogin(q.email)}
                  className="p-3 bg-white hover:bg-zinc-50 rounded-xl font-medium text-sm text-left transition-all flex items-center space-x-3 card-hover"
                  style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}
                >
                  <div className={`p-2 rounded-lg ${q.color}`}>
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <div className="font-semibold text-zinc-800 text-xs">{q.name}</div>
                    <div className="text-[11px] text-zinc-400">{q.role}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
