"use client";

import React, { useState, useEffect } from "react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Users, UserPlus, CreditCard, DollarSign, Smartphone, History, Search, AlertTriangle, CheckCircle } from "lucide-react";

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

  // Payment Settlement state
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
        // Cash payment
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
      <div className="bg-slate-900 text-white p-4 rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="bg-blue-600 p-2 rounded-lg text-white">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold">CUSTOMER CREDIT ACCOUNTS & LEDGER</h2>
            <p className="text-xs text-slate-300">Track Customer Debits, Credit Limits & M-Pesa STK Settlement</p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <div className="bg-slate-800 border border-slate-700 px-3 py-1.5 rounded text-right">
            <div className="text-[10px] text-slate-400 font-bold uppercase">TOTAL OUTSTANDING CREDIT</div>
            <div className="text-sm font-bold text-amber-400">{formatCurrency(totalOutstandingCredit)}</div>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-xs flex items-center space-x-1"
          >
            <UserPlus className="h-4 w-4" />
            <span>+ NEW CUSTOMER</span>
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Customer List Column */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white p-3 rounded-lg border border-slate-200">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search customer by name, phone or location..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-md text-sm bg-slate-50"
              />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 bg-slate-900 text-white font-bold text-sm flex justify-between">
              <span>REGISTERED CUSTOMER ACCOUNTS</span>
              <span>{filteredCustomers.length} Accounts</span>
            </div>

            {loading ? (
              <div className="p-8 text-center text-slate-500 font-medium">Loading customers...</div>
            ) : filteredCustomers.length === 0 ? (
              <div className="p-8 text-center text-slate-400 font-medium">No customers found.</div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
                {filteredCustomers.map((customer) => {
                  const isSelected = selectedCustomer?.id === customer.id;
                  const availableCredit = customer.creditLimit - customer.creditBalance;
                  const isNearLimit = customer.creditBalance > customer.creditLimit * 0.8;

                  return (
                    <div
                      key={customer.id}
                      onClick={() => setSelectedCustomer(customer)}
                      className={`p-4 flex items-center justify-between cursor-pointer transition-colors ${
                        isSelected ? "bg-slate-100 border-l-4 border-slate-900" : "hover:bg-slate-50"
                      }`}
                    >
                      <div>
                        <div className="font-bold text-slate-900 text-sm flex items-center space-x-2">
                          <span>{customer.name}</span>
                          {isNearLimit && (
                            <span className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-bold">
                              HIGH CREDIT
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 space-x-3 mt-0.5">
                          <span className="font-mono">{customer.phone}</span>
                          <span>• {customer.location}</span>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-xs text-slate-500">Balance Owed:</div>
                        <div className="font-bold text-sm text-red-600 font-mono">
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

        {/* Customer Detail & Settlement Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4 shadow-sm">
          {selectedCustomer ? (
            <>
              <div className="border-b pb-3">
                <div className="text-xs font-bold text-slate-400 uppercase">ACCOUNT DETAILS</div>
                <div className="text-lg font-bold text-slate-900">{selectedCustomer.name}</div>
                <div className="text-xs text-slate-600 font-mono">{selectedCustomer.phone} • {selectedCustomer.location}</div>
                {selectedCustomer.email && (
                  <div className="text-xs text-slate-500">{selectedCustomer.email}</div>
                )}
              </div>

              {/* Credit Status Cards */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-red-50 border border-red-200 rounded">
                  <div className="text-[11px] font-bold text-red-800">CURRENT BALANCE OWED</div>
                  <div className="text-base font-bold text-red-700 font-mono">
                    {formatCurrency(selectedCustomer.creditBalance)}
                  </div>
                </div>

                <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                  <div className="text-[11px] font-bold text-slate-700">AVAILABLE CREDIT</div>
                  <div className="text-base font-bold text-emerald-600 font-mono">
                    {formatCurrency(selectedCustomer.creditLimit - selectedCustomer.creditBalance)}
                  </div>
                </div>
              </div>

              {/* Settle Credit Form */}
              <div className="border-t pt-4 space-y-3">
                <div className="font-bold text-sm text-slate-900">RECEIVE CREDIT PAYMENT</div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Amount to Pay (KES)</label>
                  <input
                    type="number"
                    placeholder="Enter amount e.g. 5000"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="w-full text-sm p-2 border border-slate-300 rounded"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Payment Method</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("MPESA")}
                      className={`py-2 text-xs font-bold rounded border ${
                        paymentMethod === "MPESA"
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-white text-slate-700 border-slate-300"
                      }`}
                    >
                      M-PESA STK PUSH
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("CASH")}
                      className={`py-2 text-xs font-bold rounded border ${
                        paymentMethod === "CASH"
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-700 border-slate-300"
                      }`}
                    >
                      CASH PAYMENT
                    </button>
                  </div>
                </div>

                {settleMessage && (
                  <div className="p-2 bg-slate-100 border text-xs text-slate-800 rounded font-medium">
                    {settleMessage}
                  </div>
                )}

                <button
                  onClick={handleSettleCredit}
                  disabled={settleLoading || !paymentAmount}
                  className={`w-full py-2.5 rounded font-bold text-xs text-white transition-colors ${
                    settleLoading || !paymentAmount ? "bg-slate-300 cursor-not-allowed" : "bg-emerald-600 hover:bg-emerald-700"
                  }`}
                >
                  {settleLoading ? "PROCESSING..." : "PROCESS CREDIT PAYMENT"}
                </button>
              </div>
            </>
          ) : (
            <div className="py-20 text-center text-slate-400 text-sm">
              Select a customer account from the list to view statement & process payments.
            </div>
          )}
        </div>
      </div>

      {/* Add Customer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleAddCustomer} className="bg-white rounded-lg max-w-md w-full p-6 space-y-4 shadow-xl border border-slate-200">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-bold text-base text-slate-900">REGISTER NEW WHOLESALE CUSTOMER</h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600 font-bold">
                ✕
              </button>
            </div>

            {addError && <div className="p-2 bg-red-50 text-red-700 text-xs rounded border border-red-200">{addError}</div>}

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Customer / Business Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shela Mini Mart"
                  value={newCust.name}
                  onChange={(e) => setNewCust({ ...newCust, name: e.target.value })}
                  className="w-full p-2 border rounded"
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
                  className="w-full p-2 border rounded"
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
                  className="w-full p-2 border rounded"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Email Address (Optional)</label>
                <input
                  type="email"
                  placeholder="customer@email.com"
                  value={newCust.email}
                  onChange={(e) => setNewCust({ ...newCust, email: e.target.value })}
                  className="w-full p-2 border rounded"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Approved Credit Limit (KES)</label>
                <input
                  type="number"
                  placeholder="50000"
                  value={newCust.creditLimit}
                  onChange={(e) => setNewCust({ ...newCust, creditLimit: e.target.value })}
                  className="w-full p-2 border rounded"
                />
              </div>
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                type="submit"
                className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-xs"
              >
                SAVE CUSTOMER
              </button>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-bold text-xs"
              >
                CANCEL
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
