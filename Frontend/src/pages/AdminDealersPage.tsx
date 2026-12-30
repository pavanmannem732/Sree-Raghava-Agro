import React, { useEffect, useState } from "react";
import { Loader2, Plus, Search, X } from "lucide-react";
import { apiRequest } from "../api/client";
import { BrandLoader } from "../components/BrandLoader";
import { ConfirmModal } from "../components/ConfirmModal";
import { Pagination } from "../components/Pagination";
import type { Dealer } from "../types";

const PAGE_SIZE = 10;

export function AdminDealersPage() {
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [confirmSuspendDealer, setConfirmSuspendDealer] = useState<Dealer | null>(null);
  const [saving, setSaving] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    dealer_code: "",
    business_name: "",
    owner_name: "",
    mobile: "",
    village: "",
    mandal: "",
    district: "",
    owner_pin: "1234",
  });
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    apiRequest<Dealer[]>("/api/v1/admin/dealers")
      .then(setDealers)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id: string, status: string) => {
    setActionId(id);
    try {
      await apiRequest(`/api/v1/admin/dealers/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await load();
    } finally {
      setActionId(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await apiRequest("/api/v1/admin/dealers", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setShowAdd(false);
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const filteredDealers = dealers.filter((d) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      d.dealer_code.toLowerCase().includes(q) ||
      d.business_name.toLowerCase().includes(q) ||
      d.owner_name.toLowerCase().includes(q) ||
      d.mobile.toLowerCase().includes(q) ||
      (d.village || "").toLowerCase().includes(q) ||
      (d.district || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Dealer Management</h1>
          <p className="text-xs text-slate-500">Approve, suspend, and onboard participating dealers</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#005A9C] text-white text-xs font-semibold self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Dealer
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
          placeholder="Search by dealer code, business name, owner, mobile, or location"
          className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#005A9C]"
        />
      </div>

      {loading ? (
        <BrandLoader label="Loading dealers..." />
      ) : filteredDealers.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-sm text-slate-500">
          No dealers match your search.
        </div>
      ) : (
        <>
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#005A9C] text-white">
              <tr>
                <th className="px-4 py-2.5">Code</th>
                <th className="px-4 py-2.5">Business Name</th>
                <th className="px-4 py-2.5">Owner &amp; Mobile</th>
                <th className="px-4 py-2.5">Location</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDealers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((d) => (
                <tr key={d.id}>
                  <td className="px-4 py-2.5 font-semibold">{d.dealer_code}</td>
                  <td className="px-4 py-2.5 font-medium text-slate-900">{d.business_name}</td>
                  <td className="px-4 py-2.5">
                    {d.owner_name} ({d.mobile})
                  </td>
                  <td className="px-4 py-2.5 text-slate-500">
                    {[d.village, d.district].filter(Boolean).join(", ")}
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`px-2 py-0.5 rounded font-semibold capitalize ${
                        d.status === "approved"
                          ? "bg-emerald-100 text-emerald-700"
                          : d.status === "pending"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {d.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 space-x-2">
                    {d.status !== "approved" && (
                      <button
                        disabled={actionId === d.id}
                        onClick={() => updateStatus(d.id, "approved")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#00B884] text-white font-semibold border border-transparent hover:border-slate-900 hover:bg-[#009e71] transition disabled:opacity-60"
                      >
                        {actionId === d.id && <Loader2 className="w-3 h-3 animate-spin" />}
                        {actionId === d.id ? "Approving..." : "Approve"}
                      </button>
                    )}
                    {d.status !== "suspended" && (
                      <button
                        disabled={actionId === d.id}
                        onClick={() => setConfirmSuspendDealer(d)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-50 text-red-700 font-semibold border border-transparent hover:border-slate-900 hover:bg-red-100 transition disabled:opacity-60"
                      >
                        {actionId === d.id && <Loader2 className="w-3 h-3 animate-spin" />}
                        {actionId === d.id ? "Updating..." : "Suspend"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filteredDealers.length} onPageChange={setPage} />
      </>
      )}

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Add Approved Dealer</h2>
              <button onClick={() => setShowAdd(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            {error && <div className="mb-3 p-2.5 rounded bg-red-50 text-xs text-red-700">{error}</div>}
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Dealer Code (e.g. SRB-D-003)"
                  value={form.dealer_code}
                  onChange={(e) => setForm({ ...form, dealer_code: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
                <input
                  required
                  placeholder="Owner Mobile"
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <input
                required
                placeholder="Business Name"
                value={form.business_name}
                onChange={(e) => setForm({ ...form, business_name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
              <input
                required
                placeholder="Owner Full Name"
                value={form.owner_name}
                onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Village / Town"
                  value={form.village}
                  onChange={(e) => setForm({ ...form, village: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
                <input
                  placeholder="District"
                  value={form.district}
                  onChange={(e) => setForm({ ...form, district: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <input
                required
                placeholder="Initial Login PIN (default 1234)"
                value={form.owner_pin}
                onChange={(e) => setForm({ ...form, owner_pin: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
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
                  {saving ? "Creating..." : "Create Dealer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmSuspendDealer)}
        title="Suspend Dealer?"
        message={
          confirmSuspendDealer
            ? `Are you sure you want to suspend "${confirmSuspendDealer.business_name}" (${confirmSuspendDealer.dealer_code})? They will not be able to access their account from this moment.`
            : ""
        }
        confirmLabel="Yes, Suspend Dealer"
        loading={Boolean(confirmSuspendDealer && actionId === confirmSuspendDealer.id)}
        onCancel={() => setConfirmSuspendDealer(null)}
        onConfirm={async () => {
          if (!confirmSuspendDealer) return;
          await updateStatus(confirmSuspendDealer.id, "suspended");
          setConfirmSuspendDealer(null);
        }}
      />
    </div>
  );
}
