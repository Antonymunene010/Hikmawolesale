"use client";

import React, { useState, useEffect } from "react";
import { formatCurrency } from "@/lib/utils";
import { ThermalReceipt } from "./ThermalReceipt";
import { Search, Plus, Minus, Trash2, Printer, CreditCard, DollarSign, Smartphone, CheckCircle, AlertCircle, RefreshCw } from "lucide-react";

interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  unit: string;
  sellingPrice: number;
  stockQuantity: number;
}

interface Customer {
  id: string;
  name: string;
  phone: string;
  location: string;
  creditLimit: number;
  creditBalance: number;
}

interface CartItem {
  product: Product;
  quantity: number;
}

export const CounterPOS: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");

  // Cart state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderType, setOrderType] = useState<"WALK_IN" | "PHONE">("WALK_IN");
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "MPESA" | "CREDIT">("CASH");
  const [notes, setNotes] = useState("");

  // STK Push state
  const [stkLoading, setStkLoading] = useState(false);
  const [stkMessage, setStkMessage] = useState<string | null>(null);

  // Completed Order & Receipt Modal state
  const [completedOrder, setCompletedOrder] = useState<any | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resProd, resCust] = await Promise.all([
        fetch("/api/products"),
        fetch("/api/customers"),
      ]);
      const dataProd = await resProd.json();
      const dataCust = await resCust.json();

      setProducts(dataProd.products || []);
      setCustomers(dataCust.customers || []);
    } catch (err) {
      console.error("Error loading POS data:", err);
    } finally {
      setLoading(false);
    }
  };

  const categories = ["ALL", ...Array.from(new Set(products.map((p) => p.category)))];

  const filteredProducts = products.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase());
    const matchesCat = selectedCategory === "ALL" || p.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  const addToCart = (product: Product) => {
    if (product.stockQuantity <= 0) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stockQuantity) return prev;
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId) {
            const newQty = item.quantity + delta;
            if (newQty <= 0) return null;
            if (newQty > item.product.stockQuantity) return item;
            return { ...item, quantity: newQty };
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);

  const handleCustomerSelect = (cust: Customer | null) => {
    if (cust) {
      setSelectedCustomerId(cust.id);
      setCustomerName(cust.name);
      setCustomerPhone(cust.phone);
    } else {
      setSelectedCustomerId("");
      setCustomerName("");
      setCustomerPhone("");
    }
  };

  const totalAmount = cart.reduce((sum, item) => sum + item.product.sellingPrice * item.quantity, 0);

  const handleCheckout = async () => {
    if (!cart.length) return;
    if (!customerName || !customerPhone) {
      setErrorMessage("Customer name and phone number are required.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setStkMessage(null);

    try {
      const payload = {
        customerId: selectedCustomerId || null,
        customerName,
        customerPhone,
        orderType,
        paymentMethod,
        items: cart.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
        })),
        notes,
      };

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create order");
      }

      // If M-Pesa selected, initiate STK Push
      if (paymentMethod === "MPESA") {
        setStkLoading(true);
        const stkRes = await fetch("/api/payments/stk-push", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: data.order.id,
            customerId: selectedCustomerId || null,
            phoneNumber: customerPhone,
            amount: totalAmount,
            accountReference: data.order.orderNumber,
          }),
        });

        const stkData = await stkRes.json();
        setStkLoading(false);

        if (stkData.success) {
          setStkMessage(stkData.message);
        } else {
          setErrorMessage(`M-Pesa STK Push alert: ${stkData.error}`);
        }
      }

      setCompletedOrder(data.order);
      setCart([]);
      fetchData(); // Refresh product stock
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-4 max-w-7xl mx-auto">
      {/* Product Catalog Column */}
      <div className="lg:col-span-7 space-y-4">
        {/* Search & Categories Bar */}
        <div className="bg-white p-4 rounded-lg border border-slate-200 space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search product by name or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-slate-50"
            />
          </div>

          <div className="flex space-x-2 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 text-xs font-semibold rounded-full transition-colors whitespace-nowrap ${
                  selectedCategory === cat
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Product List Table */}
        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 bg-slate-900 text-white font-bold text-sm flex justify-between items-center">
            <span>WHOLESALE PRODUCT CATALOG</span>
            <span className="text-xs font-normal text-slate-300">{filteredProducts.length} Products</span>
          </div>

          {loading ? (
            <div className="p-8 text-center text-slate-500 font-medium">Loading catalog...</div>
          ) : filteredProducts.length === 0 ? (
            <div className="p-8 text-center text-slate-500 font-medium">No products found.</div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
              {filteredProducts.map((product) => {
                const inCart = cart.find((i) => i.product.id === product.id);
                const outOfStock = product.stockQuantity <= 0;
                return (
                  <div
                    key={product.id}
                    className="p-3 flex items-center justify-between hover:bg-slate-50 transition-colors"
                  >
                    <div>
                      <div className="font-bold text-slate-900 text-sm">{product.name}</div>
                      <div className="text-xs text-slate-500 space-x-2">
                        <span className="font-mono font-semibold bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                          SKU: {product.sku}
                        </span>
                        <span>Unit: {product.unit}</span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <div className="font-bold text-emerald-600 text-sm">
                          {formatCurrency(product.sellingPrice)}
                        </div>
                        <div className={`text-xs ${outOfStock ? "text-red-600 font-bold" : "text-slate-500"}`}>
                          Stock: {product.stockQuantity} {product.unit}
                        </div>
                      </div>

                      <button
                        onClick={() => addToCart(product)}
                        disabled={outOfStock}
                        className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors ${
                          outOfStock
                            ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                            : inCart
                            ? "bg-emerald-700 text-white"
                            : "bg-slate-900 text-white hover:bg-emerald-600"
                        }`}
                      >
                        {outOfStock ? "OUT OF STOCK" : inCart ? `IN CART (${inCart.quantity})` : "+ ADD"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Cart & Checkout Panel */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg flex flex-col justify-between overflow-hidden shadow-sm">
        {/* Cart Header */}
        <div className="px-4 py-3 bg-slate-900 text-white font-bold text-sm flex justify-between items-center border-b border-slate-800">
          <span>CURRENT ORDER CART</span>
          <span className="text-xs bg-emerald-600 text-white px-2 py-0.5 rounded font-mono">
            {cart.reduce((a, b) => a + b.quantity, 0)} Items
          </span>
        </div>

        {/* Cart Items List */}
        <div className="p-4 flex-1 overflow-y-auto max-h-[300px] divide-y divide-slate-100">
          {cart.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-sm font-medium">
              Cart is empty. Select items from catalog.
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.product.id} className="py-2.5 flex items-center justify-between">
                <div className="max-w-[180px]">
                  <div className="font-semibold text-slate-900 text-xs truncate">{item.product.name}</div>
                  <div className="text-[11px] text-slate-500">
                    {formatCurrency(item.product.sellingPrice)} / {item.product.unit}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <div className="flex items-center border border-slate-300 rounded bg-slate-50">
                    <button
                      onClick={() => updateQuantity(item.product.id, -1)}
                      className="p-1 hover:bg-slate-200 text-slate-700"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="px-2 font-mono text-xs font-bold text-slate-900">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.product.id, 1)}
                      className="p-1 hover:bg-slate-200 text-slate-700"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>

                  <span className="font-bold text-xs text-slate-900 w-16 text-right">
                    {formatCurrency(item.product.sellingPrice * item.quantity)}
                  </span>

                  <button
                    onClick={() => removeFromCart(item.product.id)}
                    className="text-red-500 hover:text-red-700 p-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Customer & Order Details Form */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-3">
          {/* Order Type */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">ORDER TYPE</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setOrderType("WALK_IN")}
                className={`py-1.5 text-xs font-bold rounded border ${
                  orderType === "WALK_IN"
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-700 border-slate-300"
                }`}
              >
                WALK-IN COUNTER
              </button>
              <button
                type="button"
                onClick={() => setOrderType("PHONE")}
                className={`py-1.5 text-xs font-bold rounded border ${
                  orderType === "PHONE"
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-700 border-slate-300"
                }`}
              >
                PHONE ORDER
              </button>
            </div>
          </div>

          {/* Customer Selection */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">SELECT REGISTERED CUSTOMER (OPTIONAL)</label>
            <select
              value={selectedCustomerId}
              onChange={(e) => {
                const c = customers.find((cust) => cust.id === e.target.value);
                handleCustomerSelect(c || null);
              }}
              className="w-full text-xs p-2 border border-slate-300 rounded bg-white font-medium"
            >
              <option value="">-- Guest / Counter Walk-in --</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phone}) — Credit Bal: KES {c.creditBalance.toLocaleString()}
                </option>
              ))}
            </select>
          </div>

          {/* Customer Name & Phone */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] font-semibold text-slate-600">Customer Name *</label>
              <input
                type="text"
                placeholder="Name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full text-xs p-1.5 border border-slate-300 rounded bg-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600">Phone Number *</label>
              <input
                type="text"
                placeholder="07XXXXXXXX"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full text-xs p-1.5 border border-slate-300 rounded bg-white"
              />
            </div>
          </div>

          {/* Payment Method Selector */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">PAYMENT METHOD</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("CASH")}
                className={`py-2 text-xs font-bold rounded border flex flex-col items-center justify-center space-y-1 ${
                  paymentMethod === "CASH"
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-white text-slate-700 border-slate-300"
                }`}
              >
                <DollarSign className="h-4 w-4" />
                <span>CASH</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("MPESA")}
                className={`py-2 text-xs font-bold rounded border flex flex-col items-center justify-center space-y-1 ${
                  paymentMethod === "MPESA"
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-white text-slate-700 border-slate-300"
                }`}
              >
                <Smartphone className="h-4 w-4" />
                <span>M-PESA STK</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("CREDIT")}
                className={`py-2 text-xs font-bold rounded border flex flex-col items-center justify-center space-y-1 ${
                  paymentMethod === "CREDIT"
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-white text-slate-700 border-slate-300"
                }`}
              >
                <CreditCard className="h-4 w-4" />
                <span>CREDIT</span>
              </button>
            </div>
          </div>

          {/* Credit Information Alert */}
          {paymentMethod === "CREDIT" && selectedCustomer && (
            <div className="p-2 bg-amber-50 border border-amber-200 rounded text-xs text-amber-900 font-medium">
              <div>Limit: {formatCurrency(selectedCustomer.creditLimit)}</div>
              <div>Current Balance: {formatCurrency(selectedCustomer.creditBalance)}</div>
              <div className="font-bold">
                Available: {formatCurrency(selectedCustomer.creditLimit - selectedCustomer.creditBalance)}
              </div>
            </div>
          )}

          {/* Error Message */}
          {errorMessage && (
            <div className="p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700 flex items-center space-x-1">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Checkout Button & Total */}
          <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-500 font-semibold">TOTAL PAYABLE</div>
              <div className="text-xl font-bold text-slate-900">{formatCurrency(totalAmount)}</div>
            </div>

            <button
              onClick={handleCheckout}
              disabled={isSubmitting || cart.length === 0}
              className={`px-6 py-2.5 rounded-md font-bold text-sm text-white transition-colors shadow-sm ${
                isSubmitting || cart.length === 0
                  ? "bg-slate-300 cursor-not-allowed"
                  : "bg-emerald-600 hover:bg-emerald-700"
              }`}
            >
              {isSubmitting ? "PROCESSING..." : "CONFIRM ORDER & PRINT"}
            </button>
          </div>
        </div>
      </div>

      {/* Completed Receipt Modal */}
      {completedOrder && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 overflow-y-auto no-print">
          <div className="bg-white rounded-lg max-w-md w-full p-6 space-y-4 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center space-x-2 text-emerald-600">
                <CheckCircle className="h-5 w-5" />
                <span className="font-bold text-slate-900 text-base">ORDER CREATED SUCCESSFULLY</span>
              </div>
              <button
                onClick={() => setCompletedOrder(null)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            {/* Thermal Receipt Preview */}
            <div className="border p-2 bg-slate-50 rounded">
              <ThermalReceipt order={completedOrder} />
            </div>

            {/* Print Button */}
            <div className="flex space-x-3 pt-2">
              <button
                onClick={handlePrintReceipt}
                className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded font-bold text-sm flex items-center justify-center space-x-2"
              >
                <Printer className="h-4 w-4" />
                <span>PRINT RECEIPT (80mm)</span>
              </button>

              <button
                onClick={() => setCompletedOrder(null)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-bold text-sm"
              >
                CLOSE
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
