"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Store, ArrowRight, Eye, EyeOff, Phone } from "lucide-react";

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

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4 sm:p-6">
      {/* Background Decorative Blur Circles */}
      <div className="fixed top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-emerald-100/60 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed bottom-1/4 right-1/3 w-80 h-80 bg-blue-100/50 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-md w-full bg-white rounded-3xl p-8 sm:p-10 shadow-xl shadow-slate-200/50 border border-slate-100 space-y-7">
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center bg-slate-900 text-emerald-400 p-3.5 rounded-2xl shadow-sm">
            <Store className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Hikma Wholesalers</h1>
            <p className="text-xs font-semibold text-slate-400 mt-1 flex items-center justify-center space-x-1">
              <span>Lamu Town</span>
              <span>•</span>
              <span className="text-emerald-600 font-mono">TEL 0116261116</span>
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3.5 bg-rose-50 text-rose-700 text-xs font-semibold rounded-2xl border border-rose-100 text-center">
            {error}
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">Email Address</label>
            <input
              type="email"
              required
              placeholder="staff@hikma.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 text-slate-900 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all font-medium"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">Password</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 pr-12 bg-slate-50 border border-slate-200 text-slate-900 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all font-medium"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors p-1 rounded-lg hover:bg-slate-100"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3.5 rounded-2xl font-bold text-sm text-white transition-all shadow-lg flex items-center justify-center space-x-2 ${
              loading
                ? "bg-slate-300 cursor-not-allowed shadow-none"
                : "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20 active:scale-[0.99]"
            }`}
          >
            <span>{loading ? "Signing in..." : "Sign In"}</span>
            {!loading && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        {/* Quick Demo Sign In Buttons */}
        <div className="border-t border-slate-100 pt-5 space-y-3">
          <div className="text-[11px] font-bold text-slate-400 text-center uppercase tracking-wider">
            Quick Staff Sign-In
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              onClick={() => fillQuickLogin("admin@hikma.com")}
              className="p-2.5 bg-slate-50 hover:bg-emerald-50 text-slate-800 hover:text-emerald-700 rounded-xl font-semibold text-left transition-colors border border-slate-100 truncate"
            >
              Ahmed (Owner)
            </button>
            <button
              onClick={() => fillQuickLogin("counter@hikma.com")}
              className="p-2.5 bg-slate-50 hover:bg-blue-50 text-slate-800 hover:text-blue-700 rounded-xl font-semibold text-left transition-colors border border-slate-100 truncate"
            >
              Fatuma (Counter)
            </button>
            <button
              onClick={() => fillQuickLogin("store@hikma.com")}
              className="p-2.5 bg-slate-50 hover:bg-amber-50 text-slate-800 hover:text-amber-700 rounded-xl font-semibold text-left transition-colors border border-slate-100 truncate"
            >
              Hassan (Store)
            </button>
            <button
              onClick={() => fillQuickLogin("delivery@hikma.com")}
              className="p-2.5 bg-slate-50 hover:bg-purple-50 text-slate-800 hover:text-purple-700 rounded-xl font-semibold text-left transition-colors border border-slate-100 truncate"
            >
              Omar (Delivery)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
