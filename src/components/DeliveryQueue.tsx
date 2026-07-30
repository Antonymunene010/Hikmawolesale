"use client";

import React, { useState, useEffect } from "react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Truck, MapPin, Phone, CheckCircle, UserCheck } from "lucide-react";

interface UserDriver {
  id: string;
  name: string;
  phone: string;
}

interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  totalAmount: number;
  createdAt: string;
  assignedDelivery?: UserDriver | null;
  customer?: {
    location: string;
  } | null;
  items: Array<{
    productName: string;
    quantity: number;
    unit: string;
  }>;
}

export const DeliveryQueue: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [drivers, setDrivers] = useState<UserDriver[]>([]);
  const [selectedDriverMap, setSelectedDriverMap] = useState<Record<string, string>>({});
  const [viewMode, setViewMode] = useState<"dispatch" | "payroll">("dispatch");
  const [selectedDriverPayrollId, setSelectedDriverPayrollId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDeliveries();
    fetchDrivers();
  }, []);

  const fetchDrivers = async () => {
    try {
      const res = await fetch("/api/users?role=DELIVERY");
      const data = await res.json();
      setDrivers(data.users || []);
    } catch (err) {
      console.error("Fetch drivers error:", err);
    }
  };

  const fetchDeliveries = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/orders");
      const data = await res.json();
      const deliveryOrders = (data.orders || []).filter(
        (o: Order) => o.status === "PACKED" || o.status === "OUT_FOR_DELIVERY" || o.status === "DELIVERED"
      );
      setOrders(deliveryOrders);
    } catch (err) {
      console.error("Fetch deliveries error:", err);
    } finally {
      setLoading(false);
    }
  };

  const updateDeliveryStatus = async (orderId: string, status: string) => {
    try {
      const assignedDeliveryId = selectedDriverMap[orderId] || undefined;
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, assignedDeliveryId }),
      });
      if (res.ok) {
        fetchDeliveries();
      }
    } catch (err) {
      console.error("Update delivery status error:", err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-6">
      {/* Top Banner & View Switcher */}
      <div className="card p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fadeIn">
        <div className="flex items-center space-x-3.5">
          <div className="bg-purple-600 text-white p-3 rounded-xl shadow-sm">
            <Truck className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-zinc-900">Riders & Delivery Dispatch</h2>
            <p className="text-xs text-zinc-400 font-medium">Assign Delivery Drivers & Audit Rider Work Breakdown for Payouts</p>
          </div>
        </div>

        <div className="flex bg-zinc-100 p-1 rounded-xl">
          <button
            onClick={() => setViewMode("dispatch")}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all ${
              viewMode === "dispatch"
                ? "bg-white text-zinc-900 shadow-xs"
                : "text-zinc-500 hover:text-zinc-800"
            }`}
          >
            Active Dispatch Queue
          </button>
          <button
            onClick={() => setViewMode("payroll")}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all ${
              viewMode === "payroll"
                ? "bg-white text-zinc-900 shadow-xs"
                : "text-zinc-500 hover:text-zinc-800"
            }`}
          >
            Rider Work & Payroll Summary
          </button>
        </div>
      </div>

      {/* View 1: Active Dispatch Queue */}
      {viewMode === "dispatch" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {loading ? (
            <div className="col-span-full py-12 text-center text-zinc-400 font-medium text-sm">
              Loading deliveries...
            </div>
          ) : orders.length === 0 ? (
            <div className="col-span-full py-12 text-center text-zinc-400 font-medium text-sm card p-8">
              No active deliveries found.
            </div>
          ) : (
            orders.map((order, idx) => {
              const isPacked = order.status === "PACKED";
              const isInTransit = order.status === "OUT_FOR_DELIVERY";
              const isDelivered = order.status === "DELIVERED";

              return (
                <div
                  key={order.id}
                  className={`card card-hover p-5 space-y-4 flex flex-col justify-between animate-fadeIn delay-${Math.min(idx + 1, 5)}`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between pb-3 border-b border-zinc-100/80">
                      <span className="font-mono font-bold text-xs text-zinc-900">{order.orderNumber}</span>
                      <span
                        className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full flex items-center badge-dot ${
                          isDelivered
                            ? "badge-dot-emerald bg-emerald-50 text-emerald-700"
                            : isInTransit
                            ? "badge-dot-purple bg-purple-50 text-purple-700"
                            : "badge-dot-amber bg-amber-50 text-amber-700"
                        }`}
                      >
                        {order.status.replace(/_/g, " ")}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="font-semibold text-zinc-900 text-sm">{order.customerName}</div>
                      <div className="flex items-center text-xs text-zinc-500 space-x-1.5 font-medium">
                        <Phone className="h-3.5 w-3.5 text-zinc-400" />
                        <span className="font-mono">{order.customerPhone}</span>
                      </div>
                      <div className="flex items-center text-xs text-zinc-500 space-x-1.5 font-medium">
                        <MapPin className="h-3.5 w-3.5 text-purple-500" />
                        <span>{order.customer?.location || "Lamu Waterfront"}</span>
                      </div>
                    </div>

                    {/* Driver Info or Driver Assign Selector */}
                    <div className="pt-2">
                      {order.assignedDelivery ? (
                        <div className="p-2.5 bg-purple-50/70 rounded-xl text-xs flex items-center justify-between text-purple-900">
                          <div className="flex items-center space-x-1.5 font-semibold">
                            <UserCheck className="h-3.5 w-3.5 text-purple-600" />
                            <span>Rider: {order.assignedDelivery.name}</span>
                          </div>
                          <span className="font-mono text-[11px] text-purple-700">{order.assignedDelivery.phone}</span>
                        </div>
                      ) : isPacked && drivers.length > 0 ? (
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-zinc-600 block">Assign Delivery Driver</label>
                          <select
                            value={selectedDriverMap[order.id] || ""}
                            onChange={(e) =>
                              setSelectedDriverMap((prev) => ({ ...prev, [order.id]: e.target.value }))
                            }
                            className="w-full text-xs p-2 input-clean font-medium text-zinc-900"
                          >
                            <option value="">-- Select Rider / Driver --</option>
                            {drivers.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.name} ({d.phone})
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : null}
                    </div>

                    <div className="pt-2 border-t border-zinc-100/80 space-y-1">
                      <div className="text-xs font-semibold text-zinc-600">Items to Deliver:</div>
                      <ul className="text-xs text-zinc-500 space-y-1 pl-1">
                        {order.items.map((it, i) => (
                          <li key={i} className="flex justify-between">
                            <span>{it.productName}</span>
                            <span className="font-semibold text-zinc-800 font-mono">{it.quantity} {it.unit}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-zinc-100/80 space-y-2.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-zinc-400 font-semibold uppercase text-[10px]">Total Value</span>
                      <span className="font-bold text-zinc-900 font-mono">{formatCurrency(order.totalAmount)}</span>
                    </div>

                    {isPacked && (
                      <button
                        onClick={() => updateDeliveryStatus(order.id, "OUT_FOR_DELIVERY")}
                        className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-semibold text-xs flex items-center justify-center space-x-1.5 shadow-md transition-all active:scale-[0.98]"
                      >
                        <Truck className="h-3.5 w-3.5" />
                        <span>Dispatch / Out for Delivery</span>
                      </button>
                    )}

                    {isInTransit && (
                      <button
                        onClick={() => updateDeliveryStatus(order.id, "DELIVERED")}
                        className="w-full py-2.5 gradient-primary text-white rounded-xl font-semibold text-xs flex items-center justify-center space-x-1.5 shadow-md glow-primary transition-all active:scale-[0.98]"
                      >
                        <CheckCircle className="h-3.5 w-3.5" />
                        <span>Mark Delivered</span>
                      </button>
                    )}

                    {isDelivered && (
                      <div className="p-2.5 bg-emerald-50 text-emerald-700 font-bold text-xs text-center rounded-xl">
                        ✓ Delivery Completed
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* View 2: Rider Work & Payroll Summary */}
      {viewMode === "payroll" && (
        <div className="space-y-6 animate-fadeIn">
          <div className="card p-6 space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-zinc-100">
              <div>
                <h3 className="font-bold text-base text-zinc-900">Rider Delivery Work & Payout Audit</h3>
                <p className="text-xs text-zinc-400 font-medium">Review total completed trips and delivered goods value per driver</p>
              </div>
              <span className="text-xs font-semibold bg-purple-50 text-purple-700 px-3 py-1 rounded-full uppercase">
                {drivers.length} Registered Drivers
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[700px] table-clean">
                <thead className="bg-zinc-50 text-zinc-500 font-semibold uppercase text-[10px]">
                  <tr>
                    <th className="p-3.5">Rider / Driver</th>
                    <th className="p-3.5">Phone Contact</th>
                    <th className="p-3.5 text-center">Completed Deliveries</th>
                    <th className="p-3.5 text-center">In Transit</th>
                    <th className="p-3.5 text-right">Delivered Goods Value</th>
                    <th className="p-3.5 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 font-medium">
                  {drivers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-zinc-400">No delivery drivers registered in system.</td>
                    </tr>
                  ) : (
                    drivers.map((driver) => {
                      const driverOrders = orders.filter((o) => o.assignedDelivery?.id === driver.id);
                      const completedCount = driverOrders.filter((o) => o.status === "DELIVERED").length;
                      const transitCount = driverOrders.filter((o) => o.status === "OUT_FOR_DELIVERY").length;
                      const totalDeliveredValue = driverOrders
                        .filter((o) => o.status === "DELIVERED")
                        .reduce((sum, o) => sum + o.totalAmount, 0);

                      return (
                        <tr key={driver.id} className="hover:bg-zinc-50/80 transition-colors">
                          <td className="p-3.5 font-bold text-zinc-900">{driver.name}</td>
                          <td className="p-3.5 font-mono text-zinc-600">{driver.phone}</td>
                          <td className="p-3.5 text-center font-mono font-bold text-emerald-600">
                            {completedCount} Trips
                          </td>
                          <td className="p-3.5 text-center font-mono font-semibold text-purple-600">
                            {transitCount} Active
                          </td>
                          <td className="p-3.5 text-right font-mono font-bold text-zinc-900">
                            {formatCurrency(totalDeliveredValue)}
                          </td>
                          <td className="p-3.5 text-center">
                            <button
                              onClick={() =>
                                setSelectedDriverPayrollId(
                                  selectedDriverPayrollId === driver.id ? null : driver.id
                                )
                              }
                              className="px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-lg text-xs font-semibold transition-colors"
                            >
                              {selectedDriverPayrollId === driver.id ? "Hide Manifest" : "View Trips"}
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Rider Detailed Manifest */}
          {selectedDriverPayrollId && (
            <div className="card p-6 space-y-4 animate-slideUp">
              {(() => {
                const driver = drivers.find((d) => d.id === selectedDriverPayrollId);
                const driverOrders = orders.filter((o) => o.assignedDelivery?.id === selectedDriverPayrollId);

                return (
                  <div>
                    <div className="flex justify-between items-center pb-3 border-b border-zinc-100 mb-4">
                      <div>
                        <h4 className="font-bold text-sm text-zinc-900">Delivery Manifest for {driver?.name}</h4>
                        <p className="text-xs text-zinc-400">{driverOrders.length} total assigned orders</p>
                      </div>
                      <button
                        onClick={() => setSelectedDriverPayrollId(null)}
                        className="text-xs font-semibold text-zinc-500 hover:text-zinc-800"
                      >
                        Close Manifest
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {driverOrders.length === 0 ? (
                        <div className="py-6 text-center text-zinc-400 text-xs font-medium">No delivery trips found for this rider.</div>
                      ) : (
                        driverOrders.map((ord) => (
                          <div
                            key={ord.id}
                            className="p-3.5 bg-zinc-50 rounded-xl flex items-center justify-between text-xs border border-zinc-100/80"
                          >
                            <div className="space-y-0.5">
                              <div className="font-mono font-bold text-zinc-900">{ord.orderNumber}</div>
                              <div className="text-zinc-600 font-semibold">{ord.customerName} · <span className="font-mono text-[11px] text-zinc-400">{ord.customerPhone}</span></div>
                              <div className="text-[11px] text-purple-600 font-medium">{ord.customer?.location || "Lamu Town"}</div>
                            </div>

                            <div className="text-right space-y-1">
                              <div className="font-mono font-bold text-zinc-900">{formatCurrency(ord.totalAmount)}</div>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block uppercase ${
                                  ord.status === "DELIVERED"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-purple-50 text-purple-700"
                                }`}
                              >
                                {ord.status.replace(/_/g, " ")}
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
