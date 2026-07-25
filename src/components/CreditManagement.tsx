"use client";

import React, { useState, useEffect } from "react";
import { formatCurrency } from "@/lib/utils";
import { Users, UserPlus, Search, AlertCircle, CheckCircle, Smartphone, DollarSign } from "lucide-react";

interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  location: string;
  creditLimit: number;
  creditBalance: number;
  createdAt: string;
}

export const CreditManagement: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  // New Customer Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCust, setNewCust] = useState({ name: "", phone: "", email: "", location: "", creditLimit: "50000" });
  const [addError, setAddError] = useState<string | null>(null);

  // Settlement state
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "MPESA">("MPESA");
  const [settleLoading, setSettleLoading] = useState(false);
  const [settleMessage, setSettleMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/customers");
      const data = await res.json();
      setCustomers(data.customers || []);
    } catch (err) {
      console.error("Fetch customers error:", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredCustomers = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.toLowerCase().includes(search.toLowerCase()) ||
      c.location.toLowerCase().includes(search.toLowerCase())
  );

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    try {
      const res = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newCust),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add customer");

      setShowAddModal(false);
      setNewCust({ name: "", phone: "", email: "", location: "", creditLimit: "50000" });
      fetchCustomers();
    } catch (err: any) {
      setAddError(err.message);
    }
  };

  const handleSettleCredit = async () => {
    if (!selectedCustomer || !paymentAmount) return;
    const amount = parseFloat(paymentAmount);
    if (isNaN(amount) || amount <= 0) return;

    setSettleLoading(true);
    setSettleMessage(null);

    try {
      if (paymentMethod === "MPESA") {
        const res = await fetch("/api/payments/stk-push", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerId: selectedCustomer.id,
            phoneNumber: selectedCustomer.phone,
            amount: amount,
            accountReference: selectedCustomer.name,
          }),
        });
        const data = await res.json();
        if (data.success) {
          setSettleMessage(data.message);
        } else {
          setSettleMessage(`STK Push failed: ${data.error}`);
        }
      } else {
        setSettleMessage("Cash settlement recorded.");
      }

      setPaymentAmount("");
      fetchCustomers();
    } catch (err: any) {
      setSettleMessage(`Error: ${err.message}`);
    } finally {
      setSettleLoading(false);
    }
  };

  const totalOutstandingCredit = customers.reduce((sum, c) => sum + c.creditBalance, 0);

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-6">
      {/* Header Banner */}
      <div className="bg-white p-5 rounded-3xl border border-slate-100 soft-shadow flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="bg-slate-900 text-blue-400 p-3 rounded-2xl shadow-sm">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Customer Credit Accounts</h2>
            <p className="text-xs text-slate-400 font-medium">Manage Credit Balances & M-Pesa STK Settlement</p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <div className="bg-slate-50 border border-slate-100 px-4 py-2 rounded-2xl text-right">
            <div className="text-[10px] text-slate-400 font-bold uppercase">Total Outstanding Credit</div>
            <div className="text-sm font-extrabold text-amber-600 font-mono">{formatCurrency(totalOutstandingCredit)}</div>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-xs flex items-center space-x-1.5 shadow-md shadow-emerald-600/10 transition-all"
          >
            <UserPlus className="h-4 w-4" />
            <span>+ New Customer</span>
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Customer List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white p-4 rounded-3xl border border-slate-100 soft-shadow">
            <div className="relative">
              <Search className="absolute left-4 top-3.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search customer by name, phone or location..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-100 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium text-slate-900"
              />
            </div>
          </div>

          <div className="bg-white border border-slate-100 rounded-3xl soft-shadow overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <span className="font-extrabold text-sm text-slate-900">Registered Accounts</span>
              <span className="text-xs font-bold bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full">
                {filteredCustomers.length} Accounts
              </span>
            </div>

            {loading ? (
              <div className="p-12 text-center text-slate-400 font-medium text-sm">Loading customers...</div>
            ) : filteredCustomers.length === 0 ? (
              <div className="p-12 text-center text-slate-400 font-medium text-sm">No customers found.</div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[480px] overflow-y-auto">
                {filteredCustomers.map((customer) => {
                  const isSelected = selectedCustomer?.id === customer.id;
                  const isNearLimit = customer.creditBalance > customer.creditLimit * 0.8;

                  return (
                    <div
                      key={customer.id}
                      onClick={() => setSelectedCustomer(customer)}
                      className={`p-4 flex items-center justify-between cursor-pointer transition-all ${
                        isSelected ? "bg-slate-50 border-l-4 border-slate-900" : "hover:bg-slate-50/50"
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="font-bold text-slate-900 text-sm flex items-center space-x-2">
                          <span>{customer.name}</span>
                          {isNearLimit && (
                            <span className="text-[10px] bg-rose-50 text-rose-700 px-2 py-0.5 rounded-full font-bold">
                              High Credit
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 font-medium space-x-2">
                          <span className="font-mono">{customer.phone}</span>
                          <span>• {customer.location}</span>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-[11px] text-slate-400 font-bold uppercase">Balance Owed</div>
                        <div className="font-extrabold text-sm text-rose-600 font-mono">
                          {formatCurrency(customer.creditBalance)}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Limit: {formatCurrency(customer.creditLimit)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Customer Detail & Settlement */}
        <div className="lg:col-span-5 bg-white border border-slate-100 rounded-3xl p-6 space-y-5 soft-shadow">
          {selectedCustomer ? (
            <>
              <div className="border-b border-slate-100 pb-4">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Selected Account</div>
                <div className="text-lg font-extrabold text-slate-900">{selectedCustomer.name}</div>
                <div className="text-xs text-slate-500 font-mono">{selectedCustomer.phone} • {selectedCustomer.location}</div>
                {selectedCustomer.email && (
                  <div className="text-xs text-slate-400 mt-0.5">{selectedCustomer.email}</div>
                )}
              </div>

              {/* Status Tiles */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 bg-rose-50/70 border border-rose-100 rounded-2xl space-y-0.5">
                  <div className="text-[10px] font-bold text-rose-700 uppercase">Balance Owed</div>
                  <div className="text-base font-black text-rose-700 font-mono">
                    {formatCurrency(selectedCustomer.creditBalance)}
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-2xl space-y-0.5">
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Available Credit</div>
                  <div className="text-base font-black text-emerald-600 font-mono">
                    {formatCurrency(selectedCustomer.creditLimit - selectedCustomer.creditBalance)}
                  </div>
                </div>
              </div>

              {/* Receive Payment Form */}
              <div className="border-t border-slate-100 pt-4 space-y-3">
                <div className="font-extrabold text-sm text-slate-900">Receive Payment</div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Amount (KES)</label>
                  <input
                    type="number"
                    placeholder="Enter amount e.g. 5000"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-2xl font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Payment Method</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("MPESA")}
                      className={`py-2 text-xs font-bold rounded-2xl border transition-all ${
                        paymentMethod === "MPESA"
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/10"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      M-Pesa STK
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("CASH")}
                      className={`py-2 text-xs font-bold rounded-2xl border transition-all ${
                        paymentMethod === "CASH"
                          ? "bg-slate-900 text-white border-slate-900 shadow-md"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      Cash
                    </button>
                  </div>
                </div>

                {settleMessage && (
                  <div className="p-3 bg-slate-50 border border-slate-100 text-xs text-slate-800 rounded-2xl font-medium">
                    {settleMessage}
                  </div>
                )}

                <button
                  onClick={handleSettleCredit}
                  disabled={settleLoading || !paymentAmount}
                  className={`w-full py-3 rounded-2xl font-bold text-xs text-white transition-all shadow-md ${
                    settleLoading || !paymentAmount
                      ? "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
                      : "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20 active:scale-[0.99]"
                  }`}
                >
                  {settleLoading ? "Processing..." : "Process Payment"}
                </button>
              </div>
            </>
          ) : (
            <div className="py-24 text-center text-slate-400 text-xs font-medium">
              Select a customer account to view balance and process payments.
            </div>
          )}
        </div>
      </div>

      {/* Add Customer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleAddCustomer}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-100 text-xs"
          >
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-sm text-slate-900">Register Wholesale Customer</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold p-1 rounded-full hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            {addError && <div className="p-3 bg-rose-50 text-rose-700 rounded-2xl border border-rose-100">{addError}</div>}

            <div className="space-y-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Customer / Business Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shela Mini Mart"
                  value={newCust.name}
                  onChange={(e) => setNewCust({ ...newCust, name: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-2xl bg-slate-50 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Phone Number (M-Pesa) *</label>
                <input
                  type="text"
                  required
                  placeholder="07XXXXXXXX"
                  value={newCust.phone}
                  onChange={(e) => setNewCust({ ...newCust, phone: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-2xl bg-slate-50 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Location / Shop Address *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shela Waterfront"
                  value={newCust.location}
                  onChange={(e) => setNewCust({ ...newCust, location: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-2xl bg-slate-50 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Email Address (Optional)</label>
                <input
                  type="email"
                  placeholder="customer@email.com"
                  value={newCust.email}
                  onChange={(e) => setNewCust({ ...newCust, email: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-2xl bg-slate-50 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Approved Credit Limit (KES)</label>
                <input
                  type="number"
                  placeholder="50000"
                  value={newCust.creditLimit}
                  onChange={(e) => setNewCust({ ...newCust, creditLimit: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-2xl bg-slate-50 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                type="submit"
                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold shadow-md shadow-emerald-600/10"
              >
                Save Customer
              </button>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-bold"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
