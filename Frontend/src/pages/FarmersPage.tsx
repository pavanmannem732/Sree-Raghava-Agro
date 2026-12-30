import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, UserPlus, X, AlertCircle, LayoutGrid, List } from "lucide-react";
import { ApiError, apiRequest } from "../api/client";
import { BrandLoader } from "../components/BrandLoader";
import { Pagination } from "../components/Pagination";
import type { Farmer } from "../types";

const PAGE_SIZE = 12;

export function FarmersPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<"widget" | "list">("widget");
  const [page, setPage] = useState(1);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

  const [form, setForm] = useState({
    full_name: "",
    mobile: "",
    village: "",
    mandal: "",
    district: "",
    father_or_spouse_name: "",
    land_acres: "",
    primary_crops: "",
    credit_limit: "50000",
    consent_obtained: true,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [duplicateFarmer, setDuplicateFarmer] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  const fetchFarmers = (q = "") => {
    setLoading(true);
    setPage(1);
    apiRequest<Farmer[]>(`/api/v1/farmers?q=${encodeURIComponent(q)}&limit=500`)
      .then(setFarmers)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchFarmers();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchFarmers(query);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setDuplicateFarmer(null);
    setSaving(true);
    try {
      const created = await apiRequest<Farmer>("/api/v1/farmers", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          land_acres: form.land_acres ? Number(form.land_acres) : null,
          credit_limit: Number(form.credit_limit || 50000),
        }),
      });
      setShowAdd(false);
      navigate(`/farmers/${created.id}`);
    } catch (err: any) {
      if (err instanceof ApiError && err.status === 409 && err.data?.existing_farmer) {
        setDuplicateFarmer(err.data.existing_farmer);
      } else {
        setFormError(err.message || "Failed to register farmer");
      }
    } finally {
      setSaving(false);
    }
  };

  const filteredFarmers = farmers.filter((f) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      f.mobile.toLowerCase().includes(q) ||
      f.farmer_code.toLowerCase().includes(q) ||
      f.full_name.toLowerCase().includes(q) ||
      f.village.toLowerCase().includes(q) ||
      f.mandal.toLowerCase().includes(q) ||
      f.district.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Farmers Directory</h1>
          <p className="text-xs text-slate-500">
            Search by mobile number or Farmer ID before extending new credit
          </p>
        </div>
        <button
          onClick={() => {
            setFormError(null);
            setDuplicateFarmer(null);
            setShowAdd(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#00B884] text-white text-xs font-semibold hover:opacity-95"
        >
          <UserPlus className="w-4 h-4" />
          Register Farmer
        </button>
      </div>

      <form onSubmit={handleSearch} className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            autoComplete="off"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by mobile number, Farmer ID (SRB-F-...), name, or village"
            className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#005A9C]"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2.5 rounded-lg bg-[#005A9C] text-white text-xs font-semibold hover:bg-[#00487d]"
        >
          Search
        </button>
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setViewMode("widget")}
            title="Widget View"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold transition ${
              viewMode === "widget" ? "bg-[#005A9C] text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Widget
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            title="List View"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold transition ${
              viewMode === "list" ? "bg-[#005A9C] text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <List className="w-3.5 h-3.5" />
            List
          </button>
        </div>
      </form>

      {loading ? (
        <BrandLoader label="Loading farmers..." />
      ) : filteredFarmers.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-sm text-slate-500">
          No farmers found. Try another search or register a new farmer.
        </div>
      ) : viewMode === "widget" ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredFarmers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((f) => (
              <Link
                key={f.id}
                to={`/farmers/${f.id}`}
                className="bg-white rounded-xl border border-slate-200 p-4 hover:border-[#005A9C] transition flex items-center justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-bold text-slate-900">{f.full_name}</span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-sky-50 text-[#005A9C]">
                      {f.farmer_code}
                    </span>
                    {f.is_registered_by_me && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-[#00B884]">
                        Your Farmer
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-600 mt-1">
                    {f.mobile} • {f.village}, {f.mandal}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-slate-500">Outstanding</div>
                  <div className="text-sm font-bold text-slate-900">
                    ₹ {Number(f.total_outstanding || 0).toLocaleString("en-IN")}
                  </div>
                </div>
              </Link>
            ))}
          </div>
          <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filteredFarmers.length} onPageChange={setPage} />
        </>
      ) : (
        <>
          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#005A9C] text-white">
                <tr>
                  <th className="px-4 py-2.5">Farmer ID</th>
                  <th className="px-4 py-2.5">Name</th>
                  <th className="px-4 py-2.5">Mobile</th>
                  <th className="px-4 py-2.5">Location</th>
                  <th className="px-4 py-2.5">Crops</th>
                  <th className="px-4 py-2.5 text-right">Outstanding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredFarmers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((f) => (
                  <tr
                    key={f.id}
                    onClick={() => navigate(`/farmers/${f.id}`)}
                    className="hover:bg-sky-50/60 cursor-pointer transition"
                  >
                    <td className="px-4 py-2.5 font-semibold text-[#005A9C]">{f.farmer_code}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">
                      {f.full_name}
                      {f.is_registered_by_me && (
                        <span className="ml-2 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-[#00B884]">
                          Your Farmer
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{f.mobile}</td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {f.village}, {f.mandal}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500">{f.primary_crops || "-"}</td>
                    <td className="px-4 py-2.5 text-right font-bold text-slate-900">
                      ₹ {Number(f.total_outstanding || 0).toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filteredFarmers.length} onPageChange={setPage} />
        </>
      )}

      {/* Register Farmer Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Register New Farmer</h2>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {duplicateFarmer && (
              <div className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-300 text-xs text-amber-900">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertCircle className="w-4 h-4" />
                  Duplicate Farmer Detected!
                </div>
                <p className="mt-1">
                  A farmer with mobile <strong>{duplicateFarmer.mobile}</strong> already exists:{" "}
                  <strong>{duplicateFarmer.full_name}</strong> ({duplicateFarmer.farmer_code}) —{" "}
                  {duplicateFarmer.village}.
                </p>
                <button
                  type="button"
                  onClick={() => navigate(`/farmers/${duplicateFarmer.id}`)}
                  className="mt-2 px-3 py-1.5 rounded bg-[#005A9C] text-white font-semibold"
                >
                  Open Existing Profile
                </button>
              </div>
            )}

            {formError && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    required
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number *</label>
                  <input
                    required
                    type="tel"
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Village *</label>
                  <input
                    required
                    value={form.village}
                    onChange={(e) => setForm({ ...form, village: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mandal *</label>
                  <input
                    required
                    value={form.mandal}
                    onChange={(e) => setForm({ ...form, mandal: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">District *</label>
                  <input
                    required
                    value={form.district}
                    onChange={(e) => setForm({ ...form, district: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Father / Spouse Name
                  </label>
                  <input
                    value={form.father_or_spouse_name}
                    onChange={(e) => setForm({ ...form, father_or_spouse_name: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Land (Acres)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.land_acres}
                    onChange={(e) => setForm({ ...form, land_acres: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Crops</label>
                  <input
                    value={form.primary_crops}
                    onChange={(e) => setForm({ ...form, primary_crops: e.target.value })}
                    placeholder="e.g. Paddy, Chilli"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2 pt-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={form.consent_obtained}
                  onChange={(e) => setForm({ ...form, consent_obtained: e.target.checked })}
                  className="mt-0.5"
                />
                <span>
                  Farmer consent obtained to share consolidated credit status across participating Sri
                  Raghava Biotech dealers.
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 rounded-lg hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#005A9C] rounded-lg hover:bg-[#00487d] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Register Farmer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
