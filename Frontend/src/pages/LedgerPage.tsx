import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/client";
import { BrandLoader } from "../components/BrandLoader";
import { Pagination } from "../components/Pagination";
import type { CreditSale } from "../types";

const PAGE_SIZE = 15;

export function LedgerPage() {
  const [sales, setSales] = useState<CreditSale[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setPage(1);
    const qs = statusFilter ? `?status=${statusFilter}&limit=200` : "?limit=200";
    apiRequest<CreditSale[]>(`/api/v1/ledger/sales${qs}`)
      .then(setSales)
      .finally(() => setLoading(false));
  }, [statusFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Credit Sales Ledger</h1>
          <p className="text-xs text-slate-500">Track bills, due dates, and payment statuses</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["", "unpaid", "part_paid", "overdue", "paid"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                statusFilter === st
                  ? "bg-[#005A9C] text-white"
                  : "bg-white border border-slate-200 text-slate-600"
              }`}
            >
              {st ? st.replace("_", "-") : "All"}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <BrandLoader label="Loading ledger..." />
      ) : sales.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-sm text-slate-500">
          No credit sales found for this filter.
        </div>
      ) : (
        <>
          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
            {sales.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((s) => {
            const remaining =
              Number(s.total_amount) - Number(s.paid_amount) - Number(s.adjusted_amount);
            return (
              <Link
                key={s.id}
                to={`/farmers/${s.farmer_id}`}
                className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 hover:bg-slate-50"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{s.farmer_name}</span>
                    <span className="text-xs text-slate-500">({s.farmer_code})</span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded capitalize ${
                        s.payment_status === "overdue"
                          ? "bg-red-100 text-red-700"
                          : s.payment_status === "paid"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {s.payment_status.replace("_", "-")}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Bill {s.invoice_number} • Sale: {s.sale_date} • Due: {s.due_date}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">
                    Total ₹ {Number(s.total_amount).toLocaleString("en-IN")}
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    Due ₹ {remaining.toLocaleString("en-IN")}
                  </div>
                </div>
              </Link>
            );
          })}
          </div>
          <Pagination page={page} pageSize={PAGE_SIZE} totalItems={sales.length} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
