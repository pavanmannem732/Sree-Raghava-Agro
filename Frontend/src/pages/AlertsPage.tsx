import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Loader2 } from "lucide-react";
import { apiRequest } from "../api/client";
import { BrandLoader } from "../components/BrandLoader";
import { Pagination } from "../components/Pagination";
import type { AlertItem } from "../types";

const PAGE_SIZE = 10;

export function AlertsPage() {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [markingId, setMarkingId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    apiRequest<AlertItem[]>("/api/v1/ledger/alerts")
      .then(setAlerts)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id: string) => {
    setMarkingId(id);
    try {
      await apiRequest(`/api/v1/ledger/alerts/${id}/read`, { method: "PATCH" });
      load();
    } finally {
      setMarkingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Alerts &amp; Risk Indicators</h1>
        <p className="text-xs text-slate-500">
          Early warnings for due dates, multi-dealer exposure, and credit limits
        </p>
      </div>

      {loading ? (
        <BrandLoader label="Loading alerts..." />
      ) : alerts.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-sm text-slate-500">
          No alerts found.
        </div>
      ) : (
        <>
          <div className="space-y-2.5">
            {alerts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((a) => (
              <div
                key={a.id}
                className={`bg-white rounded-xl border p-4 flex items-start justify-between gap-3 ${
                  a.is_read ? "border-slate-200 opacity-75" : "border-amber-300"
                }`}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded uppercase ${
                        a.severity === "critical"
                          ? "bg-red-100 text-red-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {a.alert_type.replace(/_/g, " ")}
                    </span>
                    {a.farmer_name &&
                      (a.farmer_id ? (
                        <Link
                          to={`/farmers/${a.farmer_id}`}
                          className="text-xs font-semibold text-[#005A9C] hover:underline"
                        >
                          {a.farmer_name} ({a.farmer_code}) →
                        </Link>
                      ) : (
                        <span className="text-xs font-semibold text-slate-800">
                          {a.farmer_name} ({a.farmer_code})
                        </span>
                      ))}
                  </div>
                  <p className="text-xs text-slate-700 mt-1.5">{a.message}</p>
                </div>
                {!a.is_read && (
                  <button
                    disabled={markingId === a.id}
                    onClick={() => markRead(a.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold text-slate-700 shrink-0 disabled:opacity-60"
                  >
                    {markingId === a.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Check className="w-3 h-3" />
                    )}
                    {markingId === a.id ? "Updating..." : "Mark Read"}
                  </button>
                )}
              </div>
            ))}
          </div>
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            totalItems={alerts.length}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
