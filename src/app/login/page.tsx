"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Store, ShieldCheck, Lock, Phone } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-xl p-8 space-y-6 shadow-2xl">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex bg-emerald-600 p-3 rounded-xl text-white shadow-md">
            <Store className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white">HIKMA WHOLESALERS</h1>
          <p className="text-xs text-slate-400 font-mono">LAMU TOWN • TEL: 0116261116</p>
        </div>

        {error && (
          <div className="p-3 bg-red-950/80 border border-red-800 text-red-200 text-xs font-semibold rounded-lg text-center">
            {error}
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1">EMAIL OR STAFF ID</label>
            <input
              type="email"
              required
              placeholder="staff@hikma.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-2.5 bg-slate-950 border border-slate-800 text-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1">PASSWORD</label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-2.5 bg-slate-950 border border-slate-800 text-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3 rounded-lg font-bold text-sm text-white transition-all shadow-md ${
              loading ? "bg-slate-700 cursor-not-allowed" : "bg-emerald-600 hover:bg-emerald-500"
            }`}
          >
            {loading ? "AUTHENTICATING..." : "SIGN IN TO SYSTEM"}
          </button>
        </form>

        {/* Quick Demo Sign In Buttons */}
        <div className="border-t border-slate-800 pt-4 space-y-2">
          <div className="text-[11px] font-bold text-slate-500 text-center uppercase tracking-wider">
            DEMO STAFF ACCOUNTS (PASSWORD: password123)
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              onClick={() => fillQuickLogin("admin@hikma.com")}
              className="p-2 bg-slate-950 hover:bg-slate-800 text-emerald-400 border border-slate-800 rounded font-semibold text-left truncate"
            >
              Ahmed (Owner)
            </button>
            <button
              onClick={() => fillQuickLogin("counter@hikma.com")}
              className="p-2 bg-slate-950 hover:bg-slate-800 text-blue-400 border border-slate-800 rounded font-semibold text-left truncate"
            >
              Fatuma (Counter)
            </button>
            <button
              onClick={() => fillQuickLogin("store@hikma.com")}
              className="p-2 bg-slate-950 hover:bg-slate-800 text-amber-400 border border-slate-800 rounded font-semibold text-left truncate"
            >
              Hassan (Store)
            </button>
            <button
              onClick={() => fillQuickLogin("delivery@hikma.com")}
              className="p-2 bg-slate-950 hover:bg-slate-800 text-purple-400 border border-slate-800 rounded font-semibold text-left truncate"
            >
              Omar (Delivery)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
