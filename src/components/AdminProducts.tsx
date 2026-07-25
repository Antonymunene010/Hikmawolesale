"use client";

import React, { useState, useEffect } from "react";
import { formatCurrency, exportToCSV } from "@/lib/utils";
import { Package, Plus, Search, AlertTriangle, Edit3, Save, Download, FileSpreadsheet, Printer, X } from "lucide-react";

interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  unit: string;
  buyingPrice: number;
  sellingPrice: number;
  stockQuantity: number;
  reorderLevel: number;
}

export const AdminProducts: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Add Product Modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: "",
    sku: "",
    category: "Sugar",
    unit: "bag",
    buyingPrice: "",
    sellingPrice: "",
    stockQuantity: "50",
    reorderLevel: "15",
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Edit Product Modal state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    sku: "",
    category: "",
    unit: "",
    buyingPrice: "",
    sellingPrice: "",
    stockQuantity: "",
    reorderLevel: "",
  });
  const [editSuccessMsg, setEditSuccessMsg] = useState<string | null>(null);

  // Reorder Sheet Modal state
  const [showReorderModal, setShowReorderModal] = useState(false);

  // Confirmation Modal state for Quick Restock
  const [confirmRestock, setConfirmRestock] = useState<{ product: Product; delta: number } | null>(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/products");
      const data = await res.json();
      setProducts(data.products || []);
    } catch (err) {
      console.error("Fetch products error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newProduct),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add product");

      setShowAddModal(false);
      setNewProduct({
        name: "",
        sku: "",
        category: "Sugar",
        unit: "bag",
        buyingPrice: "",
        sellingPrice: "",
        stockQuantity: "50",
        reorderLevel: "15",
      });
      fetchProducts();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setEditForm({
      name: p.name,
      sku: p.sku,
      category: p.category,
      unit: p.unit,
      buyingPrice: p.buyingPrice.toString(),
      sellingPrice: p.sellingPrice.toString(),
      stockQuantity: p.stockQuantity.toString(),
      reorderLevel: p.reorderLevel.toString(),
    });
    setEditSuccessMsg(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    try {
      const res = await fetch(`/api/products/${editingProduct.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update product");

      setEditSuccessMsg("Product updated.");
      setTimeout(() => {
        setEditingProduct(null);
        setEditSuccessMsg(null);
        fetchProducts();
      }, 1000);
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleExecuteRestock = async () => {
    if (!confirmRestock) return;
    try {
      const res = await fetch(`/api/products/${confirmRestock.product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stockAdjustment: confirmRestock.delta }),
      });
      if (res.ok) {
        setConfirmRestock(null);
        fetchProducts();
      }
    } catch (err) {
      console.error("Restock error:", err);
    }
  };

  const handleExportCSV = () => {
    const headers = [
      "SKU",
      "Product Name",
      "Category",
      "Unit",
      "Buying Price (KES)",
      "Selling Price (KES)",
      "Stock Level",
      "Reorder Level",
      "Stock Status",
    ];

    const rows = filteredProducts.map((p) => [
      p.sku,
      p.name,
      p.category,
      p.unit,
      p.buyingPrice,
      p.sellingPrice,
      p.stockQuantity,
      p.reorderLevel,
      p.stockQuantity <= p.reorderLevel ? "LOW STOCK" : "IN STOCK",
    ]);

    exportToCSV("Inventory_Stock_Report", headers, rows);
  };

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase())
  );

  const lowStockProducts = products.filter((p) => p.stockQuantity <= p.reorderLevel);

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-5">
      {/* Header Banner */}
      <div className="card p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 animate-fadeIn">
        <div className="flex items-center space-x-3.5">
          <div className="gradient-primary text-white p-3 rounded-xl shadow-sm">
            <Package className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-zinc-900">Inventory & Stock Control</h2>
            <p className="text-xs text-zinc-400 font-medium">Prices, Restock Quantities & Reorder Sheets</p>
          </div>
        </div>

        <div className="flex items-center space-x-2 flex-wrap gap-2">
          {lowStockProducts.length > 0 && (
            <button
              onClick={() => setShowReorderModal(true)}
              className="px-3.5 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-xl font-semibold text-xs flex items-center space-x-1.5 transition-all"
            >
              <FileSpreadsheet className="h-4 w-4 text-amber-600" />
              <span>Reorder Sheet ({lowStockProducts.length})</span>
            </button>
          )}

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
            <Plus className="h-4 w-4" />
            <span>+ Add Product</span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="card p-4 animate-fadeIn delay-1">
        <div className="relative">
          <Search className="absolute left-4 top-3.5 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Search product by name, SKU or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3 input-clean text-sm font-medium text-zinc-900 placeholder:text-zinc-400"
          />
        </div>
      </div>

      {/* Products Table */}
      <div className="w-full card overflow-hidden animate-fadeIn delay-2">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left text-xs min-w-[850px] table-clean">
            <thead className="bg-zinc-50 text-zinc-500 font-semibold uppercase text-[10px] whitespace-nowrap">
              <tr>
                <th className="p-4">SKU</th>
                <th className="p-4">Product Name</th>
                <th className="p-4">Category</th>
                <th className="p-4">Unit</th>
                <th className="p-4 text-right">Buying Price</th>
                <th className="p-4 text-right">Selling Price</th>
                <th className="p-4 text-center">Stock Level</th>
                <th className="p-4 text-center">Status</th>
                <th className="p-4 text-center">Quick Restock</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="font-medium">
              {loading ? (
                <tr>
                  <td colSpan={10} className="p-12 text-center text-zinc-400">
                    Loading inventory...
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-12 text-center text-zinc-400">
                    No products found.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const isLowStock = p.stockQuantity <= p.reorderLevel;
                  return (
                    <tr key={p.id}>
                      <td className="p-4 font-mono font-semibold text-zinc-600 whitespace-nowrap">{p.sku}</td>
                      <td className="p-4 font-semibold text-zinc-900 text-xs min-w-[180px]">{p.name}</td>
                      <td className="p-4 text-zinc-500 whitespace-nowrap">{p.category}</td>
                      <td className="p-4 text-zinc-500 font-mono whitespace-nowrap">{p.unit}</td>
                      <td className="p-4 text-right text-zinc-400 font-mono whitespace-nowrap">
                        {formatCurrency(p.buyingPrice)}
                      </td>
                      <td className="p-4 text-right font-bold text-emerald-600 text-xs font-mono whitespace-nowrap">
                        {formatCurrency(p.sellingPrice)}
                      </td>
                      <td className="p-4 text-center font-bold text-zinc-900 font-mono whitespace-nowrap text-sm">
                        {p.stockQuantity}
                      </td>
                      <td className="p-4 text-center whitespace-nowrap">
                        {isLowStock ? (
                          <span className="inline-flex items-center space-x-1 text-[10px] bg-red-50 text-red-600 px-2.5 py-0.5 rounded-full font-semibold badge-dot badge-dot-rose">
                            <span>Low Stock</span>
                          </span>
                        ) : (
                          <span className="text-[10px] bg-emerald-50 text-emerald-600 px-2.5 py-0.5 rounded-full font-semibold badge-dot badge-dot-emerald">
                            In Stock
                          </span>
                        )}
                      </td>
                      {/* Quick Restock Buttons */}
                      <td className="p-4 text-center whitespace-nowrap">
                        <div className="inline-flex space-x-1">
                          <button
                            onClick={() => setConfirmRestock({ product: p, delta: 10 })}
                            className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-semibold rounded-lg transition-colors"
                            title="Add 10 units"
                          >
                            +10
                          </button>
                          <button
                            onClick={() => setConfirmRestock({ product: p, delta: 50 })}
                            className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-semibold rounded-lg transition-colors"
                            title="Add 50 units"
                          >
                            +50
                          </button>
                        </div>
                      </td>

                      {/* Edit Button */}
                      <td className="p-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => openEditModal(p)}
                          className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-xs font-semibold transition-all inline-flex items-center space-x-1 shadow-sm"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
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

      {/* Confirmation Modal for Quick Restock */}
      {confirmRestock && (
        <div className="fixed inset-0 overlay-glass flex items-center justify-center p-4 z-50">
          <div className="card max-w-sm w-full p-6 space-y-4 text-xs animate-slideUp">
            <div className="flex items-center space-x-2 text-zinc-900 font-bold text-sm">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              <span>Confirm Stock Restock</span>
            </div>
            <p className="text-zinc-600 font-medium leading-relaxed">
              Are you sure you want to add <strong className="text-emerald-700">+{confirmRestock.delta} {confirmRestock.product.unit}s</strong> to{" "}
              <strong className="text-zinc-900">{confirmRestock.product.name}</strong>?
            </p>
            <div className="flex space-x-3 pt-2">
              <button
                onClick={handleExecuteRestock}
                className="flex-1 py-2.5 gradient-primary text-white rounded-xl font-bold shadow-md glow-primary"
              >
                Confirm Restock
              </button>
              <button
                onClick={() => setConfirmRestock(null)}
                className="px-4 py-2.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl font-semibold transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Supplier Reorder Sheet Modal */}
      {showReorderModal && (
        <div className="fixed inset-0 overlay-glass flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="card max-w-3xl w-full p-6 space-y-4 animate-slideUp">
            <div className="flex justify-between items-center pb-3 border-b border-zinc-100">
              <div>
                <h3 className="font-bold text-sm text-zinc-900">Supplier Stock Purchase Reorder Sheet</h3>
                <p className="text-xs text-zinc-400">Hikma Wholesalers · Lamu Central Warehouse</p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 bg-zinc-900 text-white rounded-xl text-xs font-semibold flex items-center space-x-1 shadow-sm"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print Reorder Sheet</span>
                </button>
                <button
                  onClick={() => setShowReorderModal(false)}
                  className="text-zinc-400 hover:text-zinc-600 p-1.5 rounded-lg hover:bg-zinc-100 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="max-h-[400px] overflow-y-auto rounded-xl" style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
              <table className="w-full text-left text-xs table-clean">
                <thead className="bg-zinc-50 text-zinc-500 font-semibold uppercase text-[10px]">
                  <tr>
                    <th className="p-3">SKU</th>
                    <th className="p-3">Product Name</th>
                    <th className="p-3">Category</th>
                    <th className="p-3 text-center">Current Stock</th>
                    <th className="p-3 text-center">Reorder Threshold</th>
                    <th className="p-3 text-center font-bold text-emerald-700">Rec. Reorder Qty</th>
                    <th className="p-3 text-right">Est. Cost (KES)</th>
                  </tr>
                </thead>
                <tbody className="font-medium">
                  {lowStockProducts.map((p) => {
                    const recQty = Math.max(20, p.reorderLevel * 3 - p.stockQuantity);
                    const estCost = recQty * p.buyingPrice;
                    return (
                      <tr key={p.id}>
                        <td className="p-3 font-mono font-semibold text-zinc-600">{p.sku}</td>
                        <td className="p-3 font-bold text-zinc-900">{p.name}</td>
                        <td className="p-3 text-zinc-500">{p.category}</td>
                        <td className="p-3 text-center font-mono font-bold text-red-600">{p.stockQuantity} {p.unit}</td>
                        <td className="p-3 text-center font-mono text-zinc-500">{p.reorderLevel} {p.unit}</td>
                        <td className="p-3 text-center font-mono font-bold text-emerald-700">{recQty} {p.unit}s</td>
                        <td className="p-3 text-right font-mono font-bold text-zinc-900">{formatCurrency(estCost)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="pt-3 border-t border-zinc-100 flex justify-between items-center text-xs font-semibold">
              <span className="text-zinc-500">{lowStockProducts.length} low-stock items identified</span>
              <div className="text-right">
                <span className="text-zinc-400 uppercase text-[10px] block font-semibold">Total Estimated Reorder Budget</span>
                <span className="text-lg font-bold text-zinc-900 font-mono">
                  {formatCurrency(
                    lowStockProducts.reduce((sum, p) => sum + Math.max(20, p.reorderLevel * 3 - p.stockQuantity) * p.buyingPrice, 0)
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 overlay-glass flex items-center justify-center p-4 z-50 overflow-y-auto">
          <form
            onSubmit={handleSaveEdit}
            className="card max-w-md w-full p-6 space-y-4 text-xs animate-slideUp"
          >
            <div className="flex justify-between items-center pb-3 border-b border-zinc-100">
              <h3 className="font-bold text-sm text-zinc-900">Edit: {editingProduct.name}</h3>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="text-zinc-400 hover:text-zinc-600 font-bold p-1.5 rounded-lg hover:bg-zinc-100 transition-colors"
              >
                ✕
              </button>
            </div>

            {editSuccessMsg && (
              <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl font-semibold text-center animate-fadeIn">
                {editSuccessMsg}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="font-semibold text-zinc-600 block mb-1.5">Product Name</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full p-2.5 input-clean text-zinc-900 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-zinc-600 block mb-1.5">SKU Code</label>
                  <input
                    type="text"
                    required
                    value={editForm.sku}
                    onChange={(e) => setEditForm({ ...editForm, sku: e.target.value })}
                    className="w-full p-2.5 input-clean font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-zinc-600 block mb-1.5">Category</label>
                  <input
                    type="text"
                    value={editForm.category}
                    onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                    className="w-full p-2.5 input-clean"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-zinc-600 block mb-1.5">Unit</label>
                  <input
                    type="text"
                    value={editForm.unit}
                    onChange={(e) => setEditForm({ ...editForm, unit: e.target.value })}
                    className="w-full p-2.5 input-clean font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-zinc-600 block mb-1.5">Stock Quantity</label>
                  <input
                    type="number"
                    value={editForm.stockQuantity}
                    onChange={(e) => setEditForm({ ...editForm, stockQuantity: e.target.value })}
                    className="w-full p-2.5 input-clean font-mono font-semibold text-zinc-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-zinc-600 block mb-1.5">Buying Price (KES)</label>
                  <input
                    type="number"
                    required
                    value={editForm.buyingPrice}
                    onChange={(e) => setEditForm({ ...editForm, buyingPrice: e.target.value })}
                    className="w-full p-2.5 input-clean font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-zinc-600 block mb-1.5">Selling Price (KES)</label>
                  <input
                    type="number"
                    required
                    value={editForm.sellingPrice}
                    onChange={(e) => setEditForm({ ...editForm, sellingPrice: e.target.value })}
                    className="w-full p-2.5 input-clean font-mono font-semibold text-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-zinc-600 block mb-1.5">Reorder Level Alert Threshold</label>
                <input
                  type="number"
                  value={editForm.reorderLevel}
                  onChange={(e) => setEditForm({ ...editForm, reorderLevel: e.target.value })}
                  className="w-full p-2.5 input-clean font-mono"
                />
              </div>
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                type="submit"
                className="flex-1 py-3 gradient-primary text-white rounded-xl font-semibold shadow-md glow-primary flex items-center justify-center space-x-1.5"
              >
                <Save className="h-4 w-4" />
                <span>Save Changes</span>
              </button>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="px-4 py-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl font-semibold transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Product Modal */}
      {showAddModal && (
        <div className="fixed inset-0 overlay-glass flex items-center justify-center p-4 z-50 overflow-y-auto">
          <form
            onSubmit={handleAddProduct}
            className="card max-w-md w-full p-6 space-y-4 text-xs animate-slideUp"
          >
            <div className="flex justify-between items-center pb-3 border-b border-zinc-100">
              <h3 className="font-bold text-sm text-zinc-900">Add New Product</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-zinc-400 hover:text-zinc-600 font-bold p-1.5 rounded-lg hover:bg-zinc-100 transition-colors"
              >
                ✕
              </button>
            </div>

            {errorMsg && <div className="p-3 bg-red-50 text-red-600 rounded-xl font-medium animate-fadeIn">{errorMsg}</div>}

            <div className="space-y-3">
              <div>
                <label className="font-semibold text-zinc-600 block mb-1.5">Product Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kabras Sugar 50kg Bag"
                  value={newProduct.name}
                  onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                  className="w-full p-2.5 input-clean"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-zinc-600 block mb-1.5">SKU Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="SUG-50KG"
                    value={newProduct.sku}
                    onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })}
                    className="w-full p-2.5 input-clean font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-zinc-600 block mb-1.5">Category</label>
                  <input
                    type="text"
                    placeholder="Sugar, Rice..."
                    value={newProduct.category}
                    onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                    className="w-full p-2.5 input-clean"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-zinc-600 block mb-1.5">Unit of Measure</label>
                  <input
                    type="text"
                    placeholder="bag, carton"
                    value={newProduct.unit}
                    onChange={(e) => setNewProduct({ ...newProduct, unit: e.target.value })}
                    className="w-full p-2.5 input-clean font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-zinc-600 block mb-1.5">Initial Stock Qty</label>
                  <input
                    type="number"
                    value={newProduct.stockQuantity}
                    onChange={(e) => setNewProduct({ ...newProduct, stockQuantity: e.target.value })}
                    className="w-full p-2.5 input-clean font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-zinc-600 block mb-1.5">Buying Price (KES)</label>
                  <input
                    type="number"
                    required
                    placeholder="6200"
                    value={newProduct.buyingPrice}
                    onChange={(e) => setNewProduct({ ...newProduct, buyingPrice: e.target.value })}
                    className="w-full p-2.5 input-clean font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-zinc-600 block mb-1.5">Selling Price (KES)</label>
                  <input
                    type="number"
                    required
                    placeholder="6700"
                    value={newProduct.sellingPrice}
                    onChange={(e) => setNewProduct({ ...newProduct, sellingPrice: e.target.value })}
                    className="w-full p-2.5 input-clean font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                type="submit"
                className="flex-1 py-3 gradient-primary text-white rounded-xl font-semibold shadow-md glow-primary"
              >
                Save Product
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
