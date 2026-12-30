import React, { useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Search, X } from "lucide-react";
import { apiRequest } from "../api/client";
import { BrandLoader } from "../components/BrandLoader";
import { ConfirmModal } from "../components/ConfirmModal";
import { Pagination } from "../components/Pagination";
import type { Product } from "../types";

const PAGE_SIZE = 10;

export function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [confirmDeactivateProduct, setConfirmDeactivateProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    category: "",
    unit: "",
    default_price: "",
  });
  const [form, setForm] = useState({
    sku: "",
    name: "",
    category: "",
    unit: "Bottle",
    default_price: "",
  });
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    apiRequest<Product[]>("/api/v1/admin/products")
      .then(setProducts)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await apiRequest("/api/v1/admin/products", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          default_price: Number(form.default_price || 0),
        }),
      });
      setShowAdd(false);
      setForm({ sku: "", name: "", category: "", unit: "Bottle", default_price: "" });
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (p: Product) => {
    setTogglingId(p.id);
    try {
      await apiRequest(`/api/v1/admin/products/${p.id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: !p.is_active }),
      });
      await load();
    } finally {
      setTogglingId(null);
    }
  };

  const openEdit = (p: Product) => {
    setError(null);
    setEditProduct(p);
    setEditForm({
      name: p.name,
      category: p.category || "",
      unit: p.unit,
      default_price: String(p.default_price),
    });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editProduct) return;
    setError(null);
    setSaving(true);
    try {
      await apiRequest(`/api/v1/admin/products/${editProduct.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: editForm.name,
          category: editForm.category || null,
          unit: editForm.unit,
          default_price: Number(editForm.default_price || 0),
        }),
      });
      setEditProduct(null);
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.sku.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q) ||
      (p.category || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Product Master</h1>
          <p className="text-xs text-slate-500">Manage Sri Raghava Biotech agricultural products</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#005A9C] text-white text-xs font-semibold self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search by SKU, product name, or category"
          className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#005A9C]"
        />
      </div>

      {loading ? (
        <BrandLoader label="Loading products..." />
      ) : filteredProducts.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-sm text-slate-500">
          No products match your search.
        </div>
      ) : (
        <>
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#005A9C] text-white">
              <tr>
                <th className="px-4 py-2.5">SKU</th>
                <th className="px-4 py-2.5">Product Name</th>
                <th className="px-4 py-2.5">Category</th>
                <th className="px-4 py-2.5">Unit</th>
                <th className="px-4 py-2.5">Default Price</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2.5 font-semibold">{p.sku}</td>
                  <td className="px-4 py-2.5 font-medium text-slate-900">{p.name}</td>
                  <td className="px-4 py-2.5 text-slate-600">{p.category || "-"}</td>
                  <td className="px-4 py-2.5">{p.unit}</td>
                  <td className="px-4 py-2.5 font-semibold">
                    ₹ {Number(p.default_price).toLocaleString("en-IN")}
                  </td>
                  <td className="px-4 py-2.5">
                    <button
                      disabled={togglingId === p.id}
                      onClick={() => {
                        if (p.is_active) {
                          setConfirmDeactivateProduct(p);
                        } else {
                          toggleActive(p);
                        }
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded font-semibold border border-transparent hover:border-slate-900 transition disabled:opacity-60 ${
                        p.is_active ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {togglingId === p.id && <Loader2 className="w-3 h-3 animate-spin" />}
                      {togglingId === p.id ? "Updating..." : p.is_active ? "Active" : "Inactive"}
                    </button>
                  </td>
                  <td className="px-4 py-2.5">
                    <button
                      onClick={() => openEdit(p)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-sky-50 text-[#005A9C] font-semibold border border-transparent hover:border-slate-900 hover:bg-sky-100 transition"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filteredProducts.length} onPageChange={setPage} />
      </>
      )}

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Add Product</h2>
              <button onClick={() => setShowAdd(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            {error && <div className="mb-3 p-2.5 rounded bg-red-50 text-xs text-red-700">{error}</div>}
            <form onSubmit={handleCreate} className="space-y-3">
              <input
                required
                placeholder="SKU (e.g. SRB-BIO-105)"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
              <input
                required
                placeholder="Product Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  placeholder="Category"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
                <input
                  required
                  placeholder="Unit"
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
                <input
                  required
                  type="number"
                  step="0.01"
                  placeholder="Price (₹)"
                  value={form.default_price}
                  onChange={(e) => setForm({ ...form, default_price: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 text-xs">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#005A9C] text-white rounded-lg disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {saving ? "Saving..." : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editProduct && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">
                Edit Product ({editProduct.sku})
              </h2>
              <button onClick={() => setEditProduct(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            {error && <div className="mb-3 p-2.5 rounded bg-red-50 text-xs text-red-700">{error}</div>}
            <form onSubmit={handleUpdate} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Product Name *</label>
                <input
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-semibold mb-1">Category</label>
                  <input
                    value={editForm.category}
                    onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Unit *</label>
                  <input
                    required
                    value={editForm.unit}
                    onChange={(e) => setEditForm({ ...editForm, unit: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Price (₹) *</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    value={editForm.default_price}
                    onChange={(e) => setEditForm({ ...editForm, default_price: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditProduct(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#005A9C] text-white rounded-lg disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {saving ? "Saving..." : "Update Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmDeactivateProduct)}
        title="Deactivate Product?"
        message={
          confirmDeactivateProduct
            ? `Are you sure you want to deactivate "${confirmDeactivateProduct.name}" (${confirmDeactivateProduct.sku})? Dealers will not see it when recording new credit sales.`
            : ""
        }
        confirmLabel="Yes, Deactivate"
        loading={Boolean(confirmDeactivateProduct && togglingId === confirmDeactivateProduct.id)}
        onCancel={() => setConfirmDeactivateProduct(null)}
        onConfirm={async () => {
          if (!confirmDeactivateProduct) return;
          await toggleActive(confirmDeactivateProduct);
          setConfirmDeactivateProduct(null);
        }}
      />
    </div>
  );
}
