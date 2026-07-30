"use client";

import React, { useState, useEffect } from "react";
import { formatCurrency } from "@/lib/utils";
import { ThermalReceipt } from "./ThermalReceipt";
import { Search, Plus, Minus, Trash2, Printer, CreditCard, DollarSign, Smartphone, CheckCircle, AlertCircle, ShoppingBag, Scissors, RotateCcw, ChevronUp, X } from "lucide-react";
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

  // Mobile Bottom Cart Drawer state
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);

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
  const parsedSplitCash = splitCashAmount ? Math.min(totalAmount, Math.max(0, parseFloat(splitCashAmount))) : 0;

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
      setIsMobileCartOpen(false);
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

  const totalCartCount = cart.reduce((a, b) => a + b.quantity, 0);

  const cartPanelContent = (
    <div className="flex flex-col h-full justify-between">
      {/* Cart Header */}
      <div className="px-5 py-4 flex justify-between items-center border-b border-zinc-100">
        <div className="flex items-center space-x-2">
          <ShoppingBag className="h-4 w-4 text-emerald-600" />
          <span className="font-bold text-sm text-zinc-900">Current Order</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-xs font-semibold gradient-primary text-white px-3 py-1 rounded-full">
            {totalCartCount} Items
          </span>
          <button
            onClick={() => setIsMobileCartOpen(false)}
            className="lg:hidden p-1.5 text-zinc-400 hover:text-zinc-600 rounded-lg hover:bg-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Cart Items List */}
      <div className="px-5 flex-1 overflow-y-auto max-h-[260px] sm:max-h-[220px]">
        {cart.length === 0 ? (
          <div className="text-center py-10 text-zinc-400 text-sm font-medium">
            Cart is empty. Select products from the catalog.
          </div>
        ) : (
          cart.map((item, idx) => (
            <div key={item.product.id} className={`py-3 flex items-center justify-between ${idx > 0 ? "border-t border-zinc-50" : ""}`}>
              <div className="max-w-[150px] sm:max-w-[170px]">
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
                  <span className="px-2 font-mono text-xs font-bold text-zinc-900">{item.quantity}</span>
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
      <div className="p-4 sm:p-5 bg-zinc-50/80 space-y-3">
        {/* Order Type Toggle */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-100 rounded-xl">
          <button
            type="button"
            onClick={() => setOrderType("WALK_IN")}
            className={`py-2 text-xs font-semibold rounded-lg transition-all ${
              orderType === "WALK_IN"
                ? "bg-white text-zinc-900 shadow-xs"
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
                ? "bg-white text-zinc-900 shadow-xs"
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
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-zinc-600 block">Payment Method</label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setPaymentMethod("CASH")}
              className={`py-2 text-xs font-semibold rounded-xl transition-all flex flex-col items-center justify-center space-y-0.5 ${
                paymentMethod === "CASH"
                  ? "gradient-primary text-white shadow-sm glow-primary"
                  : "bg-white text-zinc-600 hover:bg-zinc-50 border border-zinc-100"
              }`}
            >
              <DollarSign className="h-3.5 w-3.5" />
              <span>Cash</span>
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod("MPESA")}
              className={`py-2 text-xs font-semibold rounded-xl transition-all flex flex-col items-center justify-center space-y-0.5 ${
                paymentMethod === "MPESA"
                  ? "gradient-primary text-white shadow-sm glow-primary"
                  : "bg-white text-zinc-600 hover:bg-zinc-50 border border-zinc-100"
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>M-Pesa</span>
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod("CREDIT")}
              className={`py-2 text-xs font-semibold rounded-xl transition-all flex flex-col items-center justify-center space-y-0.5 ${
                paymentMethod === "CREDIT"
                  ? "gradient-primary text-white shadow-sm glow-primary"
                  : "bg-white text-zinc-600 hover:bg-zinc-50 border border-zinc-100"
              }`}
            >
              <CreditCard className="h-3.5 w-3.5" />
              <span>Credit</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setPaymentMethod("SPLIT")}
            className={`w-full py-2 text-xs font-semibold rounded-xl transition-all flex items-center justify-center space-x-1.5 ${
              paymentMethod === "SPLIT"
                ? "bg-purple-600 text-white shadow-sm"
                : "bg-white text-zinc-600 hover:bg-zinc-50 border border-zinc-100"
            }`}
          >
            <Scissors className="h-3.5 w-3.5" />
            <span>Split — Cash + Credit</span>
          </button>
        </div>

        {paymentMethod === "CREDIT" && (
          <div className="p-3 bg-amber-50 rounded-xl space-y-2 animate-fadeIn">
            <div className="flex justify-between items-center text-xs font-semibold text-amber-900">
              <span>Upfront Deposit</span>
              <span className="text-[11px] text-amber-600">Optional</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="Deposit amount"
                value={upfrontAmount}
                onChange={(e) => setUpfrontAmount(e.target.value)}
                className="w-full text-xs p-2 bg-white rounded-lg font-mono text-zinc-900 focus:outline-none"
              />

              <select
                value={upfrontMethod}
                onChange={(e) => setUpfrontMethod(e.target.value as "CASH" | "MPESA")}
                className="w-full text-xs p-2 bg-white rounded-lg font-medium text-zinc-900 focus:outline-none"
              >
                <option value="CASH">Cash Deposit</option>
                <option value="MPESA">M-Pesa Deposit</option>
              </select>
            </div>
          </div>
        )}

        {paymentMethod === "SPLIT" && (
          <div className="p-3 bg-purple-50 rounded-xl space-y-2 animate-fadeIn">
            <div className="flex justify-between items-center text-xs font-semibold text-purple-900">
              <span>Cash Paid Portion</span>
            </div>

            <input
              type="number"
              placeholder="Cash paid amount"
              value={splitCashAmount}
              onChange={(e) => setSplitCashAmount(e.target.value)}
              className="w-full text-xs p-2 bg-white rounded-lg font-mono text-zinc-900 focus:outline-none"
            />
          </div>
        )}

        {errorMessage && (
          <div className="p-2.5 bg-red-50 text-red-600 text-xs font-medium rounded-xl flex items-center space-x-1.5 animate-fadeIn">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Total & Checkout Button */}
        <div className="pt-2 border-t border-zinc-200/60 flex items-center justify-between">
          <div>
            <div className="text-[10px] text-zinc-400 font-semibold uppercase">Total Payable</div>
            <div className="text-xl font-extrabold text-zinc-900 font-mono">{formatCurrency(totalAmount)}</div>
          </div>

          <button
            onClick={handleCheckout}
            disabled={isSubmitting || cart.length === 0}
            className={`px-5 py-2.5 rounded-xl font-semibold text-xs text-white transition-all ${
              isSubmitting || cart.length === 0
                ? "bg-zinc-200 text-zinc-400 cursor-not-allowed"
                : "gradient-primary glow-primary hover:glow-primary-hover active:scale-[0.98]"
            }`}
          >
            {isSubmitting ? "Processing..." : "Confirm Order"}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-4 max-w-7xl mx-auto pb-28 lg:pb-6 relative">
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
                    ? "gradient-primary text-white shadow-xs"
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
            <div className="flex items-center space-x-2">
              <span className="font-bold text-sm text-zinc-900">Product Catalog</span>
              {cart.length > 0 && (
                <button
                  onClick={() => setIsMobileCartOpen(true)}
                  className="lg:hidden text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-full flex items-center space-x-1"
                >
                  <ShoppingBag className="h-3 w-3" />
                  <span>Cart ({totalCartCount})</span>
                </button>
              )}
            </div>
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
            <div className="max-h-[550px] overflow-y-auto">
              {filteredProducts.map((product) => {
                const inCart = cart.find((i) => i.product.id === product.id);
                const outOfStock = product.stockQuantity <= 0;
                return (
                  <div
                    key={product.id}
                    className="px-5 py-3.5 flex items-center justify-between hover:bg-zinc-50/80 transition-colors border-b border-zinc-50 last:border-0"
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

                      {outOfStock ? (
                        <button
                          disabled
                          className="px-4 py-2 rounded-lg text-xs font-semibold bg-zinc-100 text-zinc-300 cursor-not-allowed"
                        >
                          Unavailable
                        </button>
                      ) : inCart ? (
                        <div className="flex items-center space-x-1.5 bg-emerald-50 p-1 rounded-xl border border-emerald-200/60">
                          <button
                            onClick={() => updateQuantity(product.id, -1)}
                            className="p-1 hover:bg-white text-emerald-800 rounded-lg transition-colors shadow-2xs"
                            title="Decrease quantity"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="px-2 font-mono text-xs font-black text-emerald-900">{inCart.quantity}</span>
                          <button
                            onClick={() => updateQuantity(product.id, 1)}
                            className="p-1 hover:bg-white text-emerald-800 rounded-lg transition-colors shadow-2xs"
                            title="Increase quantity"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => addToCart(product)}
                          className="px-4 py-2 rounded-lg text-xs font-semibold bg-zinc-900 text-white hover:bg-zinc-800 transition-all shadow-xs"
                        >
                          + Add
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Desktop Cart Side Panel */}
      <div className="hidden lg:block lg:col-span-5 card overflow-hidden animate-fadeIn delay-2">
        {cartPanelContent}
      </div>

      {/* Fixed Persistent Mobile & Quick Floating Cart Bar */}
      {cart.length > 0 && (
        <div className="fixed bottom-5 inset-x-4 z-[100] animate-slideUp max-w-md mx-auto">
          <button
            onClick={() => {
              setIsMobileCartOpen(true);
              const cartElem = document.getElementById("cart-panel");
              if (cartElem) cartElem.scrollIntoView({ behavior: "smooth" });
            }}
            className="w-full py-3.5 px-5 gradient-primary text-white rounded-2xl font-bold text-xs flex items-center justify-between shadow-2xl glow-primary active:scale-[0.98] transition-all border border-white/20"
          >
            <div className="flex items-center space-x-2.5">
              <div className="bg-white/20 p-1.5 rounded-lg">
                <ShoppingBag className="h-4 w-4" />
              </div>
              <div className="text-left">
                <div className="font-bold text-xs">Active Cart ({totalCartCount} Items)</div>
                <div className="text-[10px] text-emerald-100 font-medium">Click to view checkout drawer</div>
              </div>
            </div>

            <div className="flex items-center space-x-2 font-mono text-sm font-black">
              <span>{formatCurrency(totalAmount)}</span>
              <ChevronUp className="h-5 w-5" />
            </div>
          </button>
        </div>
      )}

      {/* Mobile Cart Expandable Bottom Sheet Drawer */}
      {isMobileCartOpen && (
        <div className="lg:hidden fixed inset-0 z-[101] flex items-end">
          <div
            className="fixed inset-0 bg-zinc-950/50 backdrop-blur-xs animate-fadeIn"
            onClick={() => setIsMobileCartOpen(false)}
          />
          <div className="relative w-full bg-white rounded-t-3xl max-h-[88vh] flex flex-col z-10 animate-slideUp overflow-hidden shadow-2xl border-t border-zinc-100">
            {cartPanelContent}
          </div>
        </div>
      )}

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
