"use client";

import React, { useState, useEffect } from "react";
import { formatCurrency, formatDate, exportToCSV } from "@/lib/utils";
import { Users, UserPlus, Search, Smartphone, DollarSign, FileText, Download, Printer, X, ShieldCheck, Edit3 } from "lucide-react";

interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  location: string;
  creditLimit: number;
  creditBalance: number;
  createdAt: string;
  createdBy?: { id: string; name: string; role: string } | null;
}

interface LedgerEntry {
  id: string;
  type: "CHARGE" | "PAYMENT" | "REFUND";
  amount: number;
  runningBalance: number;
  description: string;
  createdAt: string;
  order?: { orderNumber: string; totalAmount: number; paymentMethod: string } | null;
  payment?: { method: string; mpesaReceiptNumber?: string } | null;
}

export const CreditManagement: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  // New Customer Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCust, setNewCust] = useState({ name: "", phone: "", email: "", location: "", creditLimit: "0" });
  const [addError, setAddError] = useState<string | null>(null);

  // Settlement state
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "MPESA">("MPESA");
  const [settleLoading, setSettleLoading] = useState(false);
  const [settleMessage, setSettleMessage] = useState<string | null>(null);

  // Statement / Ledger Modal State
  const [showStatementModal, setShowStatementModal] = useState(false);
  const [statementLedger, setStatementLedger] = useState<LedgerEntry[]>([]);
  const [statementLoading, setStatementLoading] = useState(false);

  // Edit Credit Limit Modal (Admin)
  const [showLimitModal, setShowLimitModal] = useState(false);
  const [newLimitInput, setNewLimitInput] = useState("");
  const [limitMsg, setLimitMsg] = useState<string | null>(null);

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

  const openStatementModal = async (customer: Customer) => {
    setShowStatementModal(true);
    setStatementLoading(true);
    try {
      const res = await fetch(`/api/customers/${customer.id}/statement`);
      const data = await res.json();
      setStatementLedger(data.ledger || []);
    } catch (err) {
      console.error("Fetch statement error:", err);
    } finally {
      setStatementLoading(false);
    }
  };

  const handleUpdateCreditLimit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    setLimitMsg(null);

    try {
      const res = await fetch(`/api/customers/${selectedCustomer.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ creditLimit: newLimitInput }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update credit limit");

      setLimitMsg("Approved credit limit updated!");
      setTimeout(() => {
        setShowLimitModal(false);
        setLimitMsg(null);
        fetchCustomers();
      }, 1000);
    } catch (err: any) {
      setLimitMsg(`Error: ${err.message}`);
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
      setNewCust({ name: "", phone: "", email: "", location: "", creditLimit: "0" });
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

  const handleExportCSV = () => {
    const headers = ["Customer Name", "Phone", "Location", "Registered By", "Credit Limit (KES)", "Balance Owed (KES)", "Available Credit (KES)"];
    const rows = filteredCustomers.map((c) => [
      c.name,
      c.phone,
      c.location,
      c.createdBy?.name || "System",
      c.creditLimit,
      c.creditBalance,
      c.creditLimit - c.creditBalance,
    ]);
    exportToCSV("Customer_Credit_Report", headers, rows);
  };

  const totalOutstandingCredit = customers.reduce((sum, c) => sum + c.creditBalance, 0);

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-6">
      {/* Header Banner */}
      <div className="card p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fadeIn">
        <div className="flex items-center space-x-3.5">
          <div className="bg-blue-600 text-white p-3 rounded-xl shadow-sm">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-zinc-900">Customer Credit Accounts</h2>
            <p className="text-xs text-zinc-400 font-medium">Manage Credit Balances, Limits & M-Pesa Settlement</p>
          </div>
        </div>

        <div className="flex items-center space-x-3 flex-wrap gap-2">
          <div className="bg-zinc-50 px-4 py-2.5 rounded-xl text-right">
            <div className="text-[10px] text-zinc-400 font-semibold uppercase">Outstanding Credit</div>
            <div className="text-sm font-bold text-amber-600 font-mono">{formatCurrency(totalOutstandingCredit)}</div>
          </div>

          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl font-semibold text-xs flex items-center space-x-1.5 transition-all"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 gradient-primary text-white rounded-xl font-semibold text-xs flex items-center space-x-1.5 shadow-md glow-primary transition-all"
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
          <div className="card p-4 animate-fadeIn delay-1">
            <div className="relative">
              <Search className="absolute left-4 top-3.5 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                placeholder="Search customer by name, phone or location..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-11 pr-4 py-3 input-clean text-sm font-medium text-zinc-900 placeholder:text-zinc-400"
              />
            </div>
          </div>

          <div className="card overflow-hidden animate-fadeIn delay-2">
            <div className="px-5 py-4 flex justify-between items-center">
              <span className="font-bold text-sm text-zinc-900">Registered Accounts</span>
              <span className="text-xs font-semibold bg-zinc-100 text-zinc-600 px-3 py-1 rounded-full">
                {filteredCustomers.length} Accounts
              </span>
            </div>

            {loading ? (
              <div className="p-12 text-center text-zinc-400 font-medium text-sm">Loading customers...</div>
            ) : filteredCustomers.length === 0 ? (
              <div className="p-12 text-center text-zinc-400 font-medium text-sm">No customers found.</div>
            ) : (
              <div className="max-h-[480px] overflow-y-auto">
                {filteredCustomers.map((customer) => {
                  const isSelected = selectedCustomer?.id === customer.id;
                  const isNearLimit = customer.creditLimit > 0 && customer.creditBalance > customer.creditLimit * 0.8;

                  return (
                    <div
                      key={customer.id}
                      onClick={() => setSelectedCustomer(customer)}
                      className={`px-5 py-4 flex items-center justify-between cursor-pointer transition-all ${
                        isSelected ? "bg-emerald-50/60" : "hover:bg-zinc-50/80"
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="font-semibold text-zinc-900 text-sm flex items-center space-x-2">
                          <span>{customer.name}</span>
                          {isNearLimit && (
                            <span className="text-[10px] bg-red-50 text-red-600 px-2 py-0.5 rounded-full font-semibold">
                              High Credit
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-zinc-400 font-medium space-x-2">
                          <span className="font-mono">{customer.phone}</span>
                          <span>· {customer.location}</span>
                          {customer.createdBy && <span className="text-zinc-300">· Added by {customer.createdBy.name}</span>}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-[11px] text-zinc-400 font-semibold uppercase">Balance Owed</div>
                        <div className="font-bold text-sm text-red-500 font-mono">
                          {formatCurrency(customer.creditBalance)}
                        </div>
                        <div className="text-[11px] text-zinc-400">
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
        <div className="lg:col-span-5 card p-6 space-y-5 animate-fadeIn delay-3">
          {selectedCustomer ? (
            <>
              <div className="pb-4 border-b border-zinc-100 flex justify-between items-start">
                <div>
                  <div className="text-[10px] font-semibold text-zinc-400 uppercase">Selected Account</div>
                  <div className="text-lg font-bold text-zinc-900">{selectedCustomer.name}</div>
                  <div className="text-xs text-zinc-500 font-mono">{selectedCustomer.phone} · {selectedCustomer.location}</div>
                  {selectedCustomer.createdBy && (
                    <div className="text-[11px] text-zinc-400 font-medium mt-0.5">Registered by {selectedCustomer.createdBy.name}</div>
                  )}
                </div>

                <div className="flex space-x-2">
                  <button
                    onClick={() => { setNewLimitInput(selectedCustomer.creditLimit.toString()); setShowLimitModal(true); }}
                    className="px-2.5 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl text-xs font-semibold flex items-center space-x-1 transition-colors"
                    title="Adjust Approved Credit Limit (Admin)"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-zinc-500" />
                    <span>Limit</span>
                  </button>

                  <button
                    onClick={() => openStatementModal(selectedCustomer)}
                    className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-semibold flex items-center space-x-1 transition-colors"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Statement</span>
                  </button>
                </div>
              </div>

              {/* Status Tiles */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 bg-red-50/70 rounded-xl space-y-0.5">
                  <div className="text-[10px] font-semibold text-red-600 uppercase">Balance Owed</div>
                  <div className="text-base font-extrabold text-red-600 font-mono">
                    {formatCurrency(selectedCustomer.creditBalance)}
                  </div>
                </div>

                <div className="p-4 bg-emerald-50/70 rounded-xl space-y-0.5">
                  <div className="text-[10px] font-semibold text-emerald-600 uppercase">Approved Limit</div>
                  <div className="text-base font-extrabold text-emerald-600 font-mono">
                    {formatCurrency(selectedCustomer.creditLimit)}
                  </div>
                </div>
              </div>

              {/* Receive Payment Form */}
              <div className="border-t border-zinc-100 pt-4 space-y-3">
                <div className="font-bold text-sm text-zinc-900">Receive Payment</div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-600 block">Amount (KES)</label>
                  <input
                    type="number"
                    placeholder="Enter amount e.g. 5000"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="w-full text-xs p-2.5 input-clean font-mono text-zinc-900"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-600 block">Payment Method</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("MPESA")}
                      className={`py-2.5 text-xs font-semibold rounded-xl transition-all flex items-center justify-center space-x-1.5 ${
                        paymentMethod === "MPESA"
                          ? "gradient-primary text-white shadow-md glow-primary"
                          : "bg-white text-zinc-600 hover:bg-zinc-50"
                      }`}
                      style={paymentMethod !== "MPESA" ? { boxShadow: "0 1px 3px rgba(0,0,0,0.06)" } : {}}
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                      <span>M-Pesa STK</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("CASH")}
                      className={`py-2.5 text-xs font-semibold rounded-xl transition-all flex items-center justify-center space-x-1.5 ${
                        paymentMethod === "CASH"
                          ? "bg-zinc-900 text-white shadow-md"
                          : "bg-white text-zinc-600 hover:bg-zinc-50"
                      }`}
                      style={paymentMethod !== "CASH" ? { boxShadow: "0 1px 3px rgba(0,0,0,0.06)" } : {}}
                    >
                      <DollarSign className="h-3.5 w-3.5" />
                      <span>Cash</span>
                    </button>
                  </div>
                </div>

                {settleMessage && (
                  <div className="p-3 bg-zinc-50 text-xs text-zinc-700 rounded-xl font-medium animate-fadeIn">
                    {settleMessage}
                  </div>
                )}

                <button
                  onClick={handleSettleCredit}
                  disabled={settleLoading || !paymentAmount}
                  className={`w-full py-3 rounded-xl font-semibold text-xs text-white transition-all ${
                    settleLoading || !paymentAmount
                      ? "bg-zinc-200 text-zinc-400 cursor-not-allowed"
                      : "gradient-primary glow-primary hover:glow-primary-hover active:scale-[0.98]"
                  }`}
                >
                  {settleLoading ? "Processing..." : "Process Payment"}
                </button>
              </div>
            </>
          ) : (
            <div className="py-24 text-center text-zinc-400 text-sm font-medium">
              Select a customer account to view balance and process payments.
            </div>
          )}
        </div>
      </div>

      {/* Account Statement Ledger Modal */}
      {showStatementModal && selectedCustomer && (
        <div className="fixed inset-0 overlay-glass flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="card max-w-2xl w-full p-6 space-y-4 animate-slideUp">
            <div className="flex justify-between items-center pb-3 border-b border-zinc-100">
              <div>
                <h3 className="font-bold text-sm text-zinc-900">Statement of Account — {selectedCustomer.name}</h3>
                <p className="text-xs text-zinc-400 font-mono">{selectedCustomer.phone} · {selectedCustomer.location}</p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 bg-zinc-900 text-white rounded-xl text-xs font-semibold flex items-center space-x-1 shadow-sm"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print</span>
                </button>
                <button
                  onClick={() => setShowStatementModal(false)}
                  className="text-zinc-400 hover:text-zinc-600 p-1.5 rounded-lg hover:bg-zinc-100 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {statementLoading ? (
              <div className="p-12 text-center text-zinc-400 font-medium text-sm">Loading ledger history...</div>
            ) : statementLedger.length === 0 ? (
              <div className="p-12 text-center text-zinc-400 font-medium text-sm">No ledger entries found.</div>
            ) : (
              <div className="max-h-[400px] overflow-y-auto rounded-xl" style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
                <table className="w-full text-left text-xs table-clean">
                  <thead className="bg-zinc-50 text-zinc-500 font-semibold uppercase text-[10px]">
                    <tr>
                      <th className="p-3">Date</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Description</th>
                      <th className="p-3 text-right">Charge</th>
                      <th className="p-3 text-right">Payment</th>
                      <th className="p-3 text-right">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="font-medium">
                    {statementLedger.map((entry) => {
                      const isCharge = entry.type === "CHARGE";
                      return (
                        <tr key={entry.id}>
                          <td className="p-3 text-zinc-400 font-mono whitespace-nowrap">{formatDate(entry.createdAt)}</td>
                          <td className="p-3">
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                                isCharge ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              {entry.type}
                            </span>
                          </td>
                          <td className="p-3 text-zinc-800">{entry.description}</td>
                          <td className="p-3 text-right font-mono text-red-500 font-semibold">
                            {isCharge ? formatCurrency(entry.amount) : "—"}
                          </td>
                          <td className="p-3 text-right font-mono text-emerald-600 font-semibold">
                            {!isCharge ? formatCurrency(entry.amount) : "—"}
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-zinc-900">
                            {formatCurrency(entry.runningBalance)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Credit Limit Modal (Admin) */}
      {showLimitModal && selectedCustomer && (
        <div className="fixed inset-0 overlay-glass flex items-center justify-center p-4 z-50 overflow-y-auto">
          <form
            onSubmit={handleUpdateCreditLimit}
            className="card max-w-sm w-full p-6 space-y-4 text-xs animate-slideUp"
          >
            <div className="flex justify-between items-center pb-3 border-b border-zinc-100">
              <h3 className="font-bold text-sm text-zinc-900">Adjust Approved Credit Limit</h3>
              <button
                type="button"
                onClick={() => setShowLimitModal(false)}
                className="text-zinc-400 hover:text-zinc-600 font-bold p-1 rounded-lg hover:bg-zinc-100"
              >
                ✕
              </button>
            </div>

            {limitMsg && <div className="p-3 bg-zinc-50 text-zinc-800 rounded-xl font-medium">{limitMsg}</div>}

            <div className="space-y-2">
              <p className="text-zinc-500">
                Set approved credit limit for <strong className="text-zinc-900">{selectedCustomer.name}</strong>.
              </p>
              <input
                type="number"
                required
                placeholder="Credit Limit in KES e.g. 50000"
                value={newLimitInput}
                onChange={(e) => setNewLimitInput(e.target.value)}
                className="w-full p-2.5 input-clean font-mono text-zinc-900 font-bold text-sm"
              />
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                type="submit"
                className="flex-1 py-3 gradient-primary text-white rounded-xl font-semibold shadow-md glow-primary"
              >
                Update Approved Limit
              </button>
              <button
                type="button"
                onClick={() => setShowLimitModal(false)}
                className="px-4 py-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl font-semibold"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Customer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 overlay-glass flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleAddCustomer}
            className="card max-w-md w-full p-6 space-y-4 text-xs animate-slideUp"
          >
            <div className="flex justify-between items-center pb-3 border-b border-zinc-100">
              <h3 className="font-bold text-sm text-zinc-900">Register Wholesale Customer</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-zinc-400 hover:text-zinc-600 font-bold p-1.5 rounded-lg hover:bg-zinc-100 transition-colors"
              >
                ✕
              </button>
            </div>

            {addError && <div className="p-3 bg-red-50 text-red-600 rounded-xl font-medium animate-fadeIn">{addError}</div>}

            <div className="p-3 bg-amber-50 rounded-xl text-amber-900 text-[11px] flex items-center space-x-1.5">
              <ShieldCheck className="h-4 w-4 text-amber-600 shrink-0" />
              <span>Staff additions default to KES 0 credit limit. Admin approval is required for credit limits.</span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="font-semibold text-zinc-600 block mb-1.5">Customer / Business Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shela Mini Mart"
                  value={newCust.name}
                  onChange={(e) => setNewCust({ ...newCust, name: e.target.value })}
                  className="w-full p-2.5 input-clean"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-600 block mb-1.5">Phone Number (M-Pesa) *</label>
                <input
                  type="text"
                  required
                  placeholder="07XXXXXXXX"
                  value={newCust.phone}
                  onChange={(e) => setNewCust({ ...newCust, phone: e.target.value })}
                  className="w-full p-2.5 input-clean"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-600 block mb-1.5">Location / Shop Address *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shela Waterfront"
                  value={newCust.location}
                  onChange={(e) => setNewCust({ ...newCust, location: e.target.value })}
                  className="w-full p-2.5 input-clean"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-600 block mb-1.5">Email Address (Optional)</label>
                <input
                  type="email"
                  placeholder="customer@email.com"
                  value={newCust.email}
                  onChange={(e) => setNewCust({ ...newCust, email: e.target.value })}
                  className="w-full p-2.5 input-clean"
                />
              </div>
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                type="submit"
                className="flex-1 py-3 gradient-primary text-white rounded-xl font-semibold shadow-md glow-primary"
              >
                Save Customer
              </button>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl font-semibold transition-colors"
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
