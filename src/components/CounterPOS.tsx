"use client";

import React, { useState, useEffect } from "react";
import { formatCurrency } from "@/lib/utils";
import { ThermalReceipt } from "./ThermalReceipt";
import { Search, Plus, Minus, Trash2, Printer, CreditCard, DollarSign, Smartphone, CheckCircle, AlertCircle, ShoppingBag, Scissors, RotateCcw } from "lucide-react";
import { ReturnProcessor } from "./ReturnProcessor";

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
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "MPESA" | "CREDIT" | "SPLIT">("CASH");
  const [upfrontAmount, setUpfrontAmount] = useState<string>("");
  const [upfrontMethod, setUpfrontMethod] = useState<"CASH" | "MPESA">("CASH");
  const [splitCashAmount, setSplitCashAmount] = useState<string>("");
  const [notes, setNotes] = useState("");

  // STK Push & Modal state
  const [stkLoading, setStkLoading] = useState(false);
  const [stkMessage, setStkMessage] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<any | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showReturnModal, setShowReturnModal] = useState(false);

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
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase());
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

  const parsedUpfront = upfrontAmount ? Math.min(totalAmount, Math.max(0, parseFloat(upfrontAmount))) : 0;
  const netCreditBalance = paymentMethod === "CREDIT" ? Math.max(0, totalAmount - parsedUpfront) : 0;

  const parsedSplitCash = splitCashAmount ? Math.min(totalAmount, Math.max(0, parseFloat(splitCashAmount))) : 0;
  const splitCreditBalance = paymentMethod === "SPLIT" ? Math.max(0, totalAmount - parsedSplitCash) : 0;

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
        upfrontAmount: paymentMethod === "CREDIT" ? parsedUpfront : 0,
        upfrontMethod: paymentMethod === "CREDIT" ? upfrontMethod : null,
        cashAmount: paymentMethod === "SPLIT" ? parsedSplitCash : 0,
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

      // If full M-Pesa OR upfront M-Pesa selected, trigger STK Push
      const triggerMpesaAmount =
        paymentMethod === "MPESA" ? totalAmount : paymentMethod === "CREDIT" && upfrontMethod === "MPESA" ? parsedUpfront : 0;

      if (triggerMpesaAmount > 0) {
        setStkLoading(true);
        const stkRes = await fetch("/api/payments/stk-push", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: data.order.id,
            customerId: selectedCustomerId || null,
            phoneNumber: customerPhone,
            amount: triggerMpesaAmount,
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
      setUpfrontAmount("");
      setSplitCashAmount("");
      fetchData();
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
      <div className="lg:col-span-7 space-y-5">
        {/* Search & Category Filter */}
        <div className="card p-5 space-y-4 animate-fadeIn">
          <div className="relative">
            <Search className="absolute left-4 top-3.5 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Search product by name or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-3 input-clean text-sm font-medium text-zinc-900 placeholder:text-zinc-400"
            />
          </div>

          <div className="flex space-x-2 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                  selectedCategory === cat
                    ? "gradient-primary text-white shadow-sm"
                    : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Product Catalog List */}
        <div className="card overflow-hidden animate-fadeIn delay-1">
          <div className="px-5 py-4 flex justify-between items-center">
            <span className="font-bold text-sm text-zinc-900">Product Catalog</span>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold bg-zinc-100 text-zinc-600 px-3 py-1 rounded-full">
                {filteredProducts.length} Items
              </span>
              <button
                onClick={() => setShowReturnModal(true)}
                className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg text-[11px] font-semibold flex items-center space-x-1 transition-colors"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Process Return</span>
              </button>
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-zinc-400 font-medium text-sm">Loading products...</div>
          ) : filteredProducts.length === 0 ? (
            <div className="p-12 text-center text-zinc-400 font-medium text-sm">No products found.</div>
          ) : (
            <div className="max-h-[500px] overflow-y-auto">
              {filteredProducts.map((product) => {
                const inCart = cart.find((i) => i.product.id === product.id);
                const outOfStock = product.stockQuantity <= 0;
                return (
                  <div
                    key={product.id}
                    className="px-5 py-3.5 flex items-center justify-between hover:bg-zinc-50/80 transition-colors"
                  >
                    <div className="space-y-0.5">
                      <div className="font-semibold text-zinc-900 text-sm">{product.name}</div>
                      <div className="flex items-center space-x-2 text-xs text-zinc-400 font-medium">
                        <span className="font-mono bg-zinc-100 px-2 py-0.5 rounded text-zinc-600 text-[11px]">
                          {product.sku}
                        </span>
                        <span>· {product.unit}</span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <div className="font-bold text-emerald-600 text-sm">
                          {formatCurrency(product.sellingPrice)}
                        </div>
                        <div className={`text-xs font-medium ${outOfStock ? "text-red-500" : "text-zinc-400"}`}>
                          {outOfStock ? "Out of stock" : `${product.stockQuantity} ${product.unit} left`}
                        </div>
                      </div>

                      <button
                        onClick={() => addToCart(product)}
                        disabled={outOfStock}
                        className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                          outOfStock
                            ? "bg-zinc-100 text-zinc-300 cursor-not-allowed"
                            : inCart
                            ? "gradient-primary text-white shadow-sm glow-primary"
                            : "bg-zinc-900 text-white hover:bg-zinc-800"
                        }`}
                      >
                        {outOfStock ? "Unavailable" : inCart ? `In Cart (${inCart.quantity})` : "+ Add"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Cart & Checkout Side Panel */}
      <div className="lg:col-span-5 card flex flex-col justify-between overflow-hidden animate-fadeIn delay-2">
        {/* Cart Header */}
        <div className="px-5 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <ShoppingBag className="h-4 w-4 text-emerald-600" />
            <span className="font-bold text-sm text-zinc-900">Current Order</span>
          </div>
          <span className="text-xs font-semibold gradient-primary text-white px-3 py-1 rounded-full">
            {cart.reduce((a, b) => a + b.quantity, 0)} Items
          </span>
        </div>

        {/* Cart Items List */}
        <div className="px-5 flex-1 overflow-y-auto max-h-[220px]">
          {cart.length === 0 ? (
            <div className="text-center py-10 text-zinc-400 text-sm font-medium">
              Cart is empty. Select products from the catalog.
            </div>
          ) : (
            cart.map((item, idx) => (
              <div key={item.product.id} className={`py-3 flex items-center justify-between ${idx > 0 ? "border-t border-zinc-50" : ""}`}>
                <div className="max-w-[170px]">
                  <div className="font-semibold text-zinc-900 text-xs truncate">{item.product.name}</div>
                  <div className="text-[11px] text-zinc-400 font-medium">
                    {formatCurrency(item.product.sellingPrice)} / {item.product.unit}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <div className="flex items-center bg-zinc-100 rounded-lg p-0.5">
                    <button
                      onClick={() => updateQuantity(item.product.id, -1)}
                      className="p-1.5 hover:bg-white rounded-md text-zinc-700 transition-colors"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="px-2.5 font-mono text-xs font-bold text-zinc-900">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.product.id, 1)}
                      className="p-1.5 hover:bg-white rounded-md text-zinc-700 transition-colors"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>

                  <span className="font-bold text-xs text-zinc-900 w-16 text-right font-mono">
                    {formatCurrency(item.product.sellingPrice * item.quantity)}
                  </span>

                  <button
                    onClick={() => removeFromCart(item.product.id)}
                    className="text-zinc-300 hover:text-red-500 p-1 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Order Info & Checkout Form */}
        <div className="p-5 bg-zinc-50/50 space-y-3.5">
          {/* Order Type Toggle */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-100 rounded-xl">
            <button
              type="button"
              onClick={() => setOrderType("WALK_IN")}
              className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                orderType === "WALK_IN"
                  ? "bg-white text-zinc-900 shadow-sm"
                  : "text-zinc-500 hover:text-zinc-700"
              }`}
            >
              Walk-in Counter
            </button>
            <button
              type="button"
              onClick={() => setOrderType("PHONE")}
              className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                orderType === "PHONE"
                  ? "bg-white text-zinc-900 shadow-sm"
                  : "text-zinc-500 hover:text-zinc-700"
              }`}
            >
              Phone Order
            </button>
          </div>

          {/* Customer Dropdown */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-zinc-600 block">Customer Account</label>
            <select
              value={selectedCustomerId}
              onChange={(e) => {
                const c = customers.find((cust) => cust.id === e.target.value);
                handleCustomerSelect(c || null);
              }}
              className="w-full text-xs p-2.5 input-clean font-medium text-zinc-900"
            >
              <option value="">-- Guest / Walk-in --</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phone}) — Credit Bal: KES {c.creditBalance.toLocaleString()}
                </option>
              ))}
            </select>
          </div>

          {/* Name & Phone Inputs */}
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Customer Name *"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full text-xs p-2.5 input-clean font-medium text-zinc-900 placeholder:text-zinc-400"
            />
            <input
              type="text"
              placeholder="Phone (07XXXXXXXX) *"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className="w-full text-xs p-2.5 input-clean font-medium text-zinc-900 placeholder:text-zinc-400"
            />
          </div>

          {/* Payment Method Pills */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-600 block">Payment Method</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("CASH")}
                className={`py-2.5 text-xs font-semibold rounded-xl transition-all flex flex-col items-center justify-center space-y-0.5 ${
                  paymentMethod === "CASH"
                    ? "gradient-primary text-white shadow-md glow-primary"
                    : "bg-white text-zinc-600 hover:bg-zinc-50"
                }`}
                style={paymentMethod !== "CASH" ? { boxShadow: "0 1px 3px rgba(0,0,0,0.06)" } : {}}
              >
                <DollarSign className="h-3.5 w-3.5" />
                <span>Cash</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("MPESA")}
                className={`py-2.5 text-xs font-semibold rounded-xl transition-all flex flex-col items-center justify-center space-y-0.5 ${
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
                onClick={() => setPaymentMethod("CREDIT")}
                className={`py-2.5 text-xs font-semibold rounded-xl transition-all flex flex-col items-center justify-center space-y-0.5 ${
                  paymentMethod === "CREDIT"
                    ? "gradient-primary text-white shadow-md glow-primary"
                    : "bg-white text-zinc-600 hover:bg-zinc-50"
                }`}
                style={paymentMethod !== "CREDIT" ? { boxShadow: "0 1px 3px rgba(0,0,0,0.06)" } : {}}
              >
                <CreditCard className="h-3.5 w-3.5" />
                <span>Credit</span>
              </button>
            </div>

            {/* Split Payment Option */}
            <button
              type="button"
              onClick={() => setPaymentMethod("SPLIT")}
              className={`w-full py-2.5 text-xs font-semibold rounded-xl transition-all flex items-center justify-center space-x-1.5 ${
                paymentMethod === "SPLIT"
                  ? "bg-purple-600 text-white shadow-md"
                  : "bg-white text-zinc-600 hover:bg-zinc-50"
              }`}
              style={paymentMethod !== "SPLIT" ? { boxShadow: "0 1px 3px rgba(0,0,0,0.06)" } : {}}
            >
              <Scissors className="h-3.5 w-3.5" />
              <span>Split — Cash + Credit</span>
            </button>
          </div>

          {/* Upfront Deposit Input for Credit Payment Method */}
          {paymentMethod === "CREDIT" && (
            <div className="p-3.5 bg-amber-50 rounded-xl space-y-2 animate-fadeIn">
              <div className="flex justify-between items-center text-xs font-semibold text-amber-900">
                <span>Upfront Deposit</span>
                <span className="text-[11px] text-amber-600">Optional</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Deposit (e.g. 2000)"
                  value={upfrontAmount}
                  onChange={(e) => setUpfrontAmount(e.target.value)}
                  className="w-full text-xs p-2.5 bg-white rounded-lg font-mono text-zinc-900 focus:outline-none focus:ring-2 focus:ring-amber-300"
                />

                <select
                  value={upfrontMethod}
                  onChange={(e) => setUpfrontMethod(e.target.value as "CASH" | "MPESA")}
                  className="w-full text-xs p-2.5 bg-white rounded-lg font-medium text-zinc-900 focus:outline-none"
                >
                  <option value="CASH">Cash Deposit</option>
                  <option value="MPESA">M-Pesa Deposit</option>
                </select>
              </div>

              {parsedUpfront > 0 && (
                <div className="text-[11px] space-y-0.5 text-amber-800 pt-1.5 border-t border-amber-200/60">
                  <div className="flex justify-between">
                    <span>Upfront Paid Now:</span>
                    <span className="font-semibold font-mono">{formatCurrency(parsedUpfront)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-amber-900">
                    <span>Net Credit Added:</span>
                    <span className="font-mono">{formatCurrency(netCreditBalance)}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Split Payment Input */}
          {paymentMethod === "SPLIT" && (
            <div className="p-3.5 bg-purple-50 rounded-xl space-y-2 animate-fadeIn">
              <div className="flex justify-between items-center text-xs font-semibold text-purple-900">
                <span>Cash + Credit Split</span>
                <span className="text-[11px] text-purple-600">Enter cash amount paid</span>
              </div>

              <input
                type="number"
                placeholder="Cash amount paid (e.g. 6000)"
                value={splitCashAmount}
                onChange={(e) => setSplitCashAmount(e.target.value)}
                className="w-full text-xs p-2.5 bg-white rounded-lg font-mono text-zinc-900 focus:outline-none focus:ring-2 focus:ring-purple-300"
              />

              {parsedSplitCash > 0 && (
                <div className="text-[11px] space-y-0.5 text-purple-800 pt-1.5 border-t border-purple-200/60">
                  <div className="flex justify-between">
                    <span>Cash Paid:</span>
                    <span className="font-semibold font-mono">{formatCurrency(parsedSplitCash)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-purple-900">
                    <span>Credit Balance:</span>
                    <span className="font-mono">{formatCurrency(splitCreditBalance)}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {errorMessage && (
            <div className="p-3 bg-red-50 text-red-600 text-xs font-medium rounded-xl flex items-center space-x-1.5 animate-fadeIn">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Total & Confirm Order */}
          <div className="pt-3 border-t border-zinc-200/60 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-zinc-400 font-semibold uppercase">Total Payable</div>
              <div className="text-2xl font-extrabold text-zinc-900 font-mono">{formatCurrency(totalAmount)}</div>
            </div>

            <button
              onClick={handleCheckout}
              disabled={isSubmitting || cart.length === 0}
              className={`px-6 py-3 rounded-xl font-semibold text-sm text-white transition-all ${
                isSubmitting || cart.length === 0
                  ? "bg-zinc-200 text-zinc-400 cursor-not-allowed"
                  : "gradient-primary glow-primary hover:glow-primary-hover active:scale-[0.98]"
              }`}
            >
              {isSubmitting ? "Processing..." : "Confirm & Print"}
            </button>
          </div>
        </div>
      </div>

      {/* Thermal Receipt Modal */}
      {completedOrder && (
        <div className="fixed inset-0 overlay-glass flex items-center justify-center p-4 z-50 overflow-y-auto no-print">
          <div className="card max-w-md w-full p-6 space-y-4 animate-slideUp">
            <div className="flex items-center justify-between pb-3">
              <div className="flex items-center space-x-2 text-emerald-600">
                <CheckCircle className="h-5 w-5" />
                <span className="font-bold text-zinc-900 text-base">Order Confirmed</span>
              </div>
              <button
                onClick={() => setCompletedOrder(null)}
                className="text-zinc-400 hover:text-zinc-600 font-bold p-1.5 rounded-lg hover:bg-zinc-100 transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-zinc-50 rounded-xl">
              <ThermalReceipt order={completedOrder} />
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                onClick={handlePrintReceipt}
                className="flex-1 py-3 gradient-primary text-white rounded-xl font-semibold text-xs flex items-center justify-center space-x-2 shadow-md glow-primary"
              >
                <Printer className="h-4 w-4" />
                <span>Print Receipt (80mm)</span>
              </button>

              <button
                onClick={() => setCompletedOrder(null)}
                className="px-4 py-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl font-semibold text-xs transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Return Processor Modal */}
      <ReturnProcessor
        isOpen={showReturnModal}
        onClose={() => setShowReturnModal(false)}
        onComplete={() => fetchData()}
      />
    </div>
  );
};
