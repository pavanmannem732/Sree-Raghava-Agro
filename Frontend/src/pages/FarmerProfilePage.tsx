import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, Loader2, Plus, IndianRupee, X } from "lucide-react";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { BrandLoader } from "../components/BrandLoader";
import { Pagination } from "../components/Pagination";
import type { CreditSale, Product } from "../types";

const PAGE_SIZE = 10;

export function FarmerProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [summaryPage, setSummaryPage] = useState(1);
  const [billsPage, setBillsPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [showSaleModal, setShowSaleModal] = useState(false);
  const [savingSale, setSavingSale] = useState(false);
  const [savingPayment, setSavingPayment] = useState(false);
  const [saleForm, setSaleForm] = useState({
    invoice_number: "",
    sale_date: new Date().toISOString().slice(0, 10),
    due_date: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    product_id: "",
    product_name: "",
    quantity: "1",
    unit_price: "",
    notes: "",
  });

  const [paySale, setPaySale] = useState<CreditSale | null>(null);
  const [payForm, setPayForm] = useState({
    amount: "",
    payment_date: new Date().toISOString().slice(0, 10),
    payment_method: "cash",
    reference_number: "",
    notes: "",
  });
  const [error, setError] = useState<string | null>(null);

  const loadData = () => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      apiRequest<any>(`/api/v1/farmers/${id}`),
      apiRequest<Product[]>("/api/v1/admin/products?active_only=true"),
    ])
      .then(([prof, prods]) => {
        setProfile(prof);
        setProducts(prods);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const isDealer = user?.role !== "company_admin";

  const handleProductSelect = (productId: string) => {
    const p = products.find((x) => x.id === productId);
    setSaleForm({
      ...saleForm,
      product_id: productId,
      product_name: p ? p.name : "",
      unit_price: p ? String(p.default_price) : "",
    });
  };

  const handleCreateSale = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavingSale(true);
    try {
      await apiRequest("/api/v1/ledger/sales", {
        method: "POST",
        body: JSON.stringify({
          farmer_id: id,
          invoice_number: saleForm.invoice_number,
          sale_date: saleForm.sale_date,
          due_date: saleForm.due_date,
          notes: saleForm.notes || null,
          items: [
            {
              product_id: saleForm.product_id || null,
              product_name: saleForm.product_name,
              quantity: Number(saleForm.quantity),
              unit_price: Number(saleForm.unit_price),
            },
          ],
        }),
      });
      setShowSaleModal(false);
      loadData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSavingSale(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paySale) return;
    setError(null);
    setSavingPayment(true);
    try {
      await apiRequest("/api/v1/ledger/payments", {
        method: "POST",
        body: JSON.stringify({
          credit_sale_id: paySale.id,
          amount: Number(payForm.amount),
          payment_date: payForm.payment_date,
          payment_method: payForm.payment_method,
          reference_number: payForm.reference_number || null,
          notes: payForm.notes || null,
        }),
      });
      setPaySale(null);
      loadData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSavingPayment(false);
    }
  };

  if (loading) return <BrandLoader label="Loading farmer profile..." />;
  if (!profile) return <div className="p-6 text-sm text-red-600">Farmer not found.</div>;

  const { farmer, snapshot, risk_indicators, dealer_summary, sales } = profile;

  return (
    <div className="space-y-6">
      <Link
        to="/farmers"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#005A9C] hover:underline"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Farmers
      </Link>

      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">{farmer.full_name}</h1>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-sky-50 text-[#005A9C]">
              {farmer.farmer_code}
            </span>
          </div>
          <div className="text-xs text-slate-600 mt-1">
            Mobile: <strong>{farmer.mobile}</strong> • {farmer.village}, {farmer.mandal},{" "}
            {farmer.district}
          </div>
          {farmer.primary_crops && (
            <div className="text-xs text-slate-500 mt-0.5">
              Crops: {farmer.primary_crops} {farmer.land_acres ? `(${farmer.land_acres} acres)` : ""}
            </div>
          )}
        </div>

        {isDealer && (
          <button
            onClick={() => {
              setError(null);
              setShowSaleModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#005A9C] text-white text-xs font-semibold hover:bg-[#00487d]"
          >
            <Plus className="w-4 h-4" />
            Add Credit Sale
          </button>
        )}
      </div>

      {/* Risk Indicators */}
      {(risk_indicators.has_overdue ||
        risk_indicators.multi_dealer_exposure ||
        risk_indicators.credit_limit_exceeded) && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 space-y-1">
            <div className="font-bold">Credit Risk Indicators (For Informed Decision)</div>
            {risk_indicators.has_overdue && (
              <div>• Farmer currently has overdue balances past the agreed due date.</div>
            )}
            {risk_indicators.multi_dealer_exposure && (
              <div>
                • Multi-dealer exposure: Active balances with{" "}
                <strong>{risk_indicators.active_dealer_count}</strong> participating dealers.
              </div>
            )}
            {risk_indicators.credit_limit_exceeded && (
              <div>
                • Consolidated outstanding exceeds configured limit of ₹{" "}
                {Number(farmer.credit_limit).toLocaleString("en-IN")}.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Consolidated Snapshot */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl p-4 border border-slate-200 border-l-4 border-l-[#00B884]">
          <div className="text-xs text-slate-500">Total Outstanding</div>
          <div className="text-lg font-bold text-slate-900 mt-1">
            ₹ {Number(snapshot.total_outstanding).toLocaleString("en-IN")}
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200 border-l-4 border-l-[#005A9C]">
          <div className="text-xs text-slate-500">Total Credit</div>
          <div className="text-lg font-bold text-slate-900 mt-1">
            ₹ {Number(snapshot.total_credit).toLocaleString("en-IN")}
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200 border-l-4 border-l-emerald-500">
          <div className="text-xs text-slate-500">Total Paid</div>
          <div className="text-lg font-bold text-slate-900 mt-1">
            ₹ {Number(snapshot.total_paid).toLocaleString("en-IN")}
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200 border-l-4 border-l-amber-500">
          <div className="text-xs text-slate-500">Overdue Amount</div>
          <div className="text-lg font-bold text-amber-700 mt-1">
            ₹ {Number(snapshot.overdue_amount).toLocaleString("en-IN")}
          </div>
        </div>
      </div>

      {/* Dealer-wise Credit Summary (Company Admin only) */}
      {!isDealer && (
        <div className="space-y-3">
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 font-bold text-sm text-[#005A9C]">
              Dealer-wise Credit Summary
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#005A9C] text-white">
                  <tr>
                    <th className="px-4 py-2.5">Dealer</th>
                    <th className="px-4 py-2.5">Credit</th>
                    <th className="px-4 py-2.5">Paid</th>
                    <th className="px-4 py-2.5">Outstanding</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dealer_summary.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-4 text-slate-500 text-center">
                        No dealer credit records yet.
                      </td>
                    </tr>
                  ) : (
                    dealer_summary
                      .slice((summaryPage - 1) * PAGE_SIZE, summaryPage * PAGE_SIZE)
                      .map((row: any) => (
                        <tr key={row.dealer_id}>
                          <td className="px-4 py-2.5 font-medium text-slate-800">{row.dealer_name}</td>
                          <td className="px-4 py-2.5">₹ {Number(row.credit).toLocaleString("en-IN")}</td>
                          <td className="px-4 py-2.5">₹ {Number(row.paid).toLocaleString("en-IN")}</td>
                          <td className="px-4 py-2.5 font-semibold">
                            ₹ {Number(row.outstanding).toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-2.5">
                            <span
                              className={`px-2 py-0.5 rounded font-semibold ${
                                row.status === "Overdue"
                                  ? "bg-red-100 text-red-700"
                                  : row.status === "Paid"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <Pagination
            page={summaryPage}
            pageSize={PAGE_SIZE}
            totalItems={dealer_summary.length}
            onPageChange={setSummaryPage}
          />
        </div>
      )}

      {/* Own Bills / Credit Sales */}
      <div className="space-y-3">
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 font-bold text-sm text-slate-900">
            {isDealer ? "Your Credit Bills with Farmer" : "All Network Credit Bills"}
          </div>
          <div className="divide-y divide-slate-100">
            {sales.length === 0 ? (
              <div className="p-4 text-xs text-slate-500">No credit bills recorded yet.</div>
            ) : (
              sales.slice((billsPage - 1) * PAGE_SIZE, billsPage * PAGE_SIZE).map((s: CreditSale) => {
                const remaining =
                  Number(s.total_amount) - Number(s.paid_amount) - Number(s.adjusted_amount);
                return (
                  <div
                    key={s.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{s.invoice_number}</span>
                        <span className="text-[11px] text-slate-500">({s.transaction_code})</span>
                        {!isDealer && s.dealer_name && (
                          <span className="text-[11px] text-[#005A9C] font-medium">
                            • {s.dealer_name}
                          </span>
                        )}
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 capitalize">
                          {s.payment_status.replace("_", "-")}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        Sale: {s.sale_date} • Due: {s.due_date} • Total: ₹{" "}
                        {Number(s.total_amount).toLocaleString("en-IN")} • Remaining:{" "}
                        <strong>₹ {remaining.toLocaleString("en-IN")}</strong>
                      </div>
                    </div>
                    {isDealer && remaining > 0 && (
                      <button
                        onClick={() => {
                          setError(null);
                          setPaySale(s);
                          setPayForm({
                            amount: String(remaining),
                            payment_date: new Date().toISOString().slice(0, 10),
                            payment_method: "cash",
                            reference_number: "",
                            notes: "",
                          });
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#00B884] text-white text-xs font-semibold hover:opacity-95 self-start sm:self-center"
                      >
                        <IndianRupee className="w-3.5 h-3.5" />
                        Record Payment
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
        <Pagination
          page={billsPage}
          pageSize={PAGE_SIZE}
          totalItems={sales.length}
          onPageChange={setBillsPage}
        />
      </div>

      {/* Add Credit Sale Modal */}
      {showSaleModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Add Credit Sale</h2>
              <button onClick={() => setShowSaleModal(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            {error && (
              <div className="mb-3 p-2.5 rounded bg-red-50 text-xs text-red-700">{error}</div>
            )}
            <form onSubmit={handleCreateSale} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Invoice / Bill Number *</label>
                <input
                  required
                  value={saleForm.invoice_number}
                  onChange={(e) => setSaleForm({ ...saleForm, invoice_number: e.target.value })}
                  placeholder="e.g. INV-2026-001"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Sale Date *</label>
                  <input
                    type="date"
                    required
                    value={saleForm.sale_date}
                    onChange={(e) => setSaleForm({ ...saleForm, sale_date: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Due Date *</label>
                  <input
                    type="date"
                    required
                    value={saleForm.due_date}
                    onChange={(e) => setSaleForm({ ...saleForm, due_date: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Select Product</label>
                <select
                  value={saleForm.product_id}
                  onChange={(e) => handleProductSelect(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  <option value="">-- Custom / Select from Master --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (₹{p.default_price})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Product Name *</label>
                <input
                  required
                  value={saleForm.product_name}
                  onChange={(e) => setSaleForm({ ...saleForm, product_name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Quantity *</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    value={saleForm.quantity}
                    onChange={(e) => setSaleForm({ ...saleForm, quantity: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Unit Price (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={saleForm.unit_price}
                    onChange={(e) => setSaleForm({ ...saleForm, unit_price: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSaleModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSale}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#005A9C] rounded-lg disabled:opacity-60"
                >
                  {savingSale && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {savingSale ? "Saving..." : "Save Credit Sale"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {paySale && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">
                Record Payment ({paySale.invoice_number})
              </h2>
              <button onClick={() => setPaySale(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            {error && (
              <div className="mb-3 p-2.5 rounded bg-red-50 text-xs text-red-700">{error}</div>
            )}
            <form onSubmit={handleRecordPayment} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Amount (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={payForm.amount}
                  onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Payment Date *</label>
                  <input
                    type="date"
                    required
                    value={payForm.payment_date}
                    onChange={(e) => setPayForm({ ...payForm, payment_date: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Method *</label>
                  <select
                    value={payForm.payment_method}
                    onChange={(e) => setPayForm({ ...payForm, payment_method: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="bank">Bank Transfer</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">UPI / Bank Reference</label>
                <input
                  value={payForm.reference_number}
                  onChange={(e) => setPayForm({ ...payForm, reference_number: e.target.value })}
                  placeholder="Optional reference number"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPaySale(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPayment}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#00B884] rounded-lg disabled:opacity-60"
                >
                  {savingPayment && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {savingPayment ? "Saving..." : "Save Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
