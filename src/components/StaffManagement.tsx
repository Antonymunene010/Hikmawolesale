"use client";

import React, { useState, useEffect } from "react";
import { formatDate } from "@/lib/utils";
import { Users, UserPlus, Shield, ShoppingCart, Warehouse, Truck, Edit3, Key, CheckCircle, XCircle } from "lucide-react";

interface UserAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "ADMIN" | "COUNTER" | "STORE" | "DELIVERY";
  isActive: boolean;
  createdAt: string;
}

export const StaffManagement: React.FC = () => {
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState(true);

  // Add Staff Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newStaff, setNewStaff] = useState({
    name: "",
    email: "",
    phone: "",
    role: "COUNTER" as const,
    password: "",
  });
  const [addError, setAddError] = useState<string | null>(null);

  // Edit/Password Modal
  const [editingStaff, setEditingStaff] = useState<UserAccount | null>(null);
  const [editForm, setEditForm] = useState({ name: "", phone: "", role: "COUNTER" as any, password: "" });
  const [editMsg, setEditMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/users");
      const data = await res.json();
      setUsers(data.users || []);
    } catch (err) {
      console.error("Fetch users error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newStaff),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create staff account");

      setShowAddModal(false);
      setNewStaff({ name: "", email: "", phone: "", role: "COUNTER", password: "" });
      fetchUsers();
    } catch (err: any) {
      setAddError(err.message);
    }
  };

  const handleToggleActive = async (user: UserAccount) => {
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      if (res.ok) fetchUsers();
    } catch (err) {
      console.error("Toggle active error:", err);
    }
  };

  const openEditModal = (u: UserAccount) => {
    setEditingStaff(u);
    setEditForm({ name: u.name, phone: u.phone, role: u.role, password: "" });
    setEditMsg(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;

    try {
      const payload: any = {
        name: editForm.name,
        phone: editForm.phone,
        role: editForm.role,
      };
      if (editForm.password) payload.password = editForm.password;

      const res = await fetch(`/api/users/${editingStaff.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update staff account");

      setEditMsg("Staff updated successfully!");
      setTimeout(() => {
        setEditingStaff(null);
        setEditMsg(null);
        fetchUsers();
      }, 1000);
    } catch (err: any) {
      setEditMsg(`Error: ${err.message}`);
    }
  };

  const roleIcons = {
    ADMIN: Shield,
    COUNTER: ShoppingCart,
    STORE: Warehouse,
    DELIVERY: Truck,
  };

  const roleStyles = {
    ADMIN: "bg-emerald-50 text-emerald-700",
    COUNTER: "bg-blue-50 text-blue-700",
    STORE: "bg-amber-50 text-amber-700",
    DELIVERY: "bg-purple-50 text-purple-700",
  };

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-6">
      {/* Header Banner */}
      <div className="card p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 animate-fadeIn">
        <div className="flex items-center space-x-3.5">
          <div className="gradient-primary text-white p-3 rounded-xl shadow-sm">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-zinc-900">Staff Account Management</h2>
            <p className="text-xs text-zinc-400 font-medium">Create & Manage System Staff Roles & Passwords</p>
          </div>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 gradient-primary text-white rounded-xl font-semibold text-xs flex items-center space-x-1.5 shadow-md glow-primary transition-all"
        >
          <UserPlus className="h-4 w-4" />
          <span>+ Add Staff Account</span>
        </button>
      </div>

      {/* Staff Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {loading ? (
          <div className="col-span-full py-12 text-center text-zinc-400 font-medium text-sm">
            Loading staff accounts...
          </div>
        ) : users.length === 0 ? (
          <div className="col-span-full py-12 text-center text-zinc-400 font-medium text-sm card p-8">
            No active staff accounts found.
          </div>
        ) : (
          users.map((staff, idx) => {
            const Icon = roleIcons[staff.role] || Shield;
            const style = roleStyles[staff.role] || "bg-zinc-100 text-zinc-600";

            return (
              <div
                key={staff.id}
                className={`card card-hover p-5 space-y-4 flex flex-col justify-between animate-fadeIn delay-${Math.min(idx + 1, 5)}`}
              >
                <div className="space-y-3">
                  <div className="flex justify-between items-start">
                    <div className={`p-2.5 rounded-xl ${style}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className={`text-[10px] font-semibold uppercase px-2.5 py-0.5 rounded-full ${style}`}>
                      {staff.role} STAFF
                    </span>
                  </div>

                  <div>
                    <div className="font-bold text-zinc-900 text-sm">{staff.name}</div>
                    <div className="text-xs text-zinc-400 font-medium">{staff.email}</div>
                    <div className="text-xs text-zinc-500 font-mono mt-1">{staff.phone}</div>
                  </div>
                </div>

                <div className="pt-3 border-t border-zinc-100 space-y-2">
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="text-zinc-400 font-medium">Joined: {formatDate(staff.createdAt)}</span>
                    <button
                      onClick={() => handleToggleActive(staff)}
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-md flex items-center space-x-1 ${
                        staff.isActive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
                      }`}
                    >
                      {staff.isActive ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                      <span>{staff.isActive ? "Active" : "Inactive"}</span>
                    </button>
                  </div>

                  <button
                    onClick={() => openEditModal(staff)}
                    className="w-full py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all shadow-sm"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit Staff Details</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Staff Modal */}
      {showAddModal && (
        <div className="fixed inset-0 overlay-glass flex items-center justify-center p-4 z-50 overflow-y-auto">
          <form
            onSubmit={handleAddStaff}
            className="card max-w-md w-full p-6 space-y-4 text-xs animate-slideUp"
          >
            <div className="flex justify-between items-center pb-3 border-b border-zinc-100">
              <h3 className="font-bold text-sm text-zinc-900">Add New Staff Account</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-zinc-400 hover:text-zinc-600 font-bold p-1.5 rounded-lg hover:bg-zinc-100 transition-colors"
              >
                ✕
              </button>
            </div>

            {addError && <div className="p-3 bg-red-50 text-red-600 rounded-xl font-medium animate-fadeIn">{addError}</div>}

            <div className="space-y-3">
              <div>
                <label className="font-semibold text-zinc-600 block mb-1.5">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Hassan Omar"
                  value={newStaff.name}
                  onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })}
                  className="w-full p-2.5 input-clean"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-zinc-600 block mb-1.5">Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="staff@hikma.com"
                    value={newStaff.email}
                    onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
                    className="w-full p-2.5 input-clean"
                  />
                </div>
                <div>
                  <label className="font-semibold text-zinc-600 block mb-1.5">Phone Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="07XXXXXXXX"
                    value={newStaff.phone}
                    onChange={(e) => setNewStaff({ ...newStaff, phone: e.target.value })}
                    className="w-full p-2.5 input-clean"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-zinc-600 block mb-1.5">Staff System Role *</label>
                <select
                  value={newStaff.role}
                  onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value as any })}
                  className="w-full p-2.5 input-clean font-medium text-zinc-900"
                >
                  <option value="COUNTER">Counter POS Staff</option>
                  <option value="STORE">Store / Warehouse Staff</option>
                  <option value="DELIVERY">Delivery Staff / Rider</option>
                  <option value="ADMIN">System Administrator</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-zinc-600 block mb-1.5">Password *</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={newStaff.password}
                  onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })}
                  className="w-full p-2.5 input-clean"
                />
              </div>
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                type="submit"
                className="flex-1 py-3 gradient-primary text-white rounded-xl font-semibold shadow-md glow-primary"
              >
                Save Staff Account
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

      {/* Edit Staff Modal */}
      {editingStaff && (
        <div className="fixed inset-0 overlay-glass flex items-center justify-center p-4 z-50 overflow-y-auto">
          <form
            onSubmit={handleSaveEdit}
            className="card max-w-md w-full p-6 space-y-4 text-xs animate-slideUp"
          >
            <div className="flex justify-between items-center pb-3 border-b border-zinc-100">
              <h3 className="font-bold text-sm text-zinc-900">Edit Staff: {editingStaff.name}</h3>
              <button
                type="button"
                onClick={() => setEditingStaff(null)}
                className="text-zinc-400 hover:text-zinc-600 font-bold p-1.5 rounded-lg hover:bg-zinc-100 transition-colors"
              >
                ✕
              </button>
            </div>

            {editMsg && <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl font-semibold text-center">{editMsg}</div>}

            <div className="space-y-3">
              <div>
                <label className="font-semibold text-zinc-600 block mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full p-2.5 input-clean"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-600 block mb-1.5">Phone Number</label>
                <input
                  type="text"
                  required
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="w-full p-2.5 input-clean"
                />
              </div>

              <div>
                <label className="font-semibold text-zinc-600 block mb-1.5">Role</label>
                <select
                  value={editForm.role}
                  onChange={(e) => setEditForm({ ...editForm, role: e.target.value as any })}
                  className="w-full p-2.5 input-clean font-medium text-zinc-900"
                >
                  <option value="COUNTER">Counter POS Staff</option>
                  <option value="STORE">Store / Warehouse Staff</option>
                  <option value="DELIVERY">Delivery Staff / Rider</option>
                  <option value="ADMIN">System Administrator</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-zinc-600 block mb-1.5">Reset Password (Optional)</label>
                <input
                  type="password"
                  placeholder="Leave blank to keep current password"
                  value={editForm.password}
                  onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                  className="w-full p-2.5 input-clean"
                />
              </div>
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                type="submit"
                className="flex-1 py-3 gradient-primary text-white rounded-xl font-semibold shadow-md glow-primary"
              >
                Save Changes
              </button>
              <button
                type="button"
                onClick={() => setEditingStaff(null)}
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
