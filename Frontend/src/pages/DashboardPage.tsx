import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, IndianRupee, Search, UserPlus, Users, Receipt } from "lucide-react";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { BrandLoader } from "../components/BrandLoader";
import type { AlertItem } from "../types";

function formatINR(val: number | string) {
  return `₹ ${Number(val || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest<any>("/api/v1/reports/dashboard"),
      apiRequest<AlertItem[]>("/api/v1/ledger/alerts?unread_only=true"),
    ])
      .then(([dash, al]) => {
        setData(dash);
        setAlerts(al.slice(0, 5));
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <BrandLoader label="Loading dashboard..." />;
  }

  const kpis = data?.kpis || {};
  const isAdmin = user?.role === "company_admin";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {isAdmin ? "Network Overview" : "Dealer Dashboard"}
          </h1>
          <p className="text-xs text-slate-500">
            Welcome back, {user?.full_name} {user?.dealer_name ? `(${user.dealer_name})` : ""}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/farmers"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#005A9C] text-white text-xs font-semibold hover:bg-[#00487d]"
          >
            <Search className="w-3.5 h-3.5" />
            Search / Add Farmer
          </Link>
          {!isAdmin && (
            <Link
              to="/ledger"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#00B884] text-white text-xs font-semibold hover:opacity-95"
            >
              <Receipt className="w-3.5 h-3.5" />
              Credit Ledger
            </Link>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-xl p-4 border border-slate-200 border-l-4 border-l-[#00B884] shadow-xs">
          <div className="text-xs text-slate-500 font-medium">Total Outstanding</div>
          <div className="text-lg sm:text-xl font-bold text-slate-900 mt-1">
            {formatINR(kpis.total_outstanding)}
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200 border-l-4 border-l-[#005A9C] shadow-xs">
          <div className="text-xs text-slate-500 font-medium">Total Credit</div>
          <div className="text-lg sm:text-xl font-bold text-slate-900 mt-1">
            {formatINR(kpis.total_credit)}
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200 border-l-4 border-l-emerald-500 shadow-xs">
          <div className="text-xs text-slate-500 font-medium">Total Paid</div>
          <div className="text-lg sm:text-xl font-bold text-slate-900 mt-1">
            {formatINR(kpis.total_paid)}
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200 border-l-4 border-l-amber-500 shadow-xs">
          <div className="text-xs text-slate-500 font-medium">Overdue Amount</div>
          <div className="text-lg sm:text-xl font-bold text-amber-700 mt-1">
            {formatINR(kpis.overdue_amount)}
          </div>
        </div>
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-xl p-4 border border-slate-200 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-sky-50 text-[#005A9C]">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500">Active Credit Farmers</div>
            <div className="text-base font-bold text-slate-900">{kpis.active_farmers || 0}</div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-amber-50 text-amber-600">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500">Overdue Bills</div>
            <div className="text-base font-bold text-slate-900">{kpis.overdue_bills || 0}</div>
          </div>
        </div>
        {isAdmin && data?.dealer_counts ? (
          <div className="bg-white rounded-xl p-4 border border-slate-200 flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-emerald-50 text-[#00B884]">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500">Dealers (Pending Approval)</div>
              <div className="text-base font-bold text-slate-900">
                {data.dealer_counts.total_dealers} ({data.dealer_counts.pending_dealers} pending)
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl p-4 border border-slate-200 flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-emerald-50 text-[#00B884]">
              <IndianRupee className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500">Informed Credit Policy</div>
              <div className="text-xs font-medium text-slate-700">
                Check consolidated snapshot before new credit
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Early Warning Alerts */}
      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-slate-900">Recent Early-Warning Alerts</h2>
          <Link to="/alerts" className="text-xs font-semibold text-[#005A9C] hover:underline">
            View all
          </Link>
        </div>
        {alerts.length === 0 ? (
          <p className="text-xs text-slate-500">No unread alerts right now.</p>
        ) : (
          <div className="space-y-2">
            {alerts.map((a) =>
              a.farmer_id ? (
                <Link
                  key={a.id}
                  to={`/farmers/${a.farmer_id}`}
                  className={`block p-3 rounded-lg text-xs border transition hover:shadow-sm ${
                    a.severity === "critical"
                      ? "bg-red-50 border-red-200 text-red-800 hover:border-red-400"
                      : "bg-amber-50 border-amber-200 text-amber-800 hover:border-amber-400"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{a.farmer_name || "Farmer Alert"}</span>
                    <span className="text-[11px] font-semibold text-[#005A9C]">View credit details →</span>
                  </div>
                  <div className="mt-0.5">{a.message}</div>
                </Link>
              ) : (
                <div
                  key={a.id}
                  className={`p-3 rounded-lg text-xs border ${
                    a.severity === "critical"
                      ? "bg-red-50 border-red-200 text-red-800"
                      : "bg-amber-50 border-amber-200 text-amber-800"
                  }`}
                >
                  <div className="font-semibold">{a.farmer_name || "Farmer Alert"}</div>
                  <div className="mt-0.5">{a.message}</div>
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
