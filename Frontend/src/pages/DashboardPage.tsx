import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Globe,
  IndianRupee,
  Mail,
  MapPin,
  Phone,
  Search,
  UserPlus,
  Users,
  Receipt,
} from "lucide-react";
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
        setAlerts(al.slice(0, 3));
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

      {/* Branded Sri Raghava Biotech Footer */}
      <footer className="rounded-2xl bg-gradient-to-r from-[#003E6B] via-[#005A9C] to-[#00796B] text-white p-6 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="bg-white rounded-xl p-1.5 shadow-xs">
                <img
                  src="/sri-raghava-logo.png"
                  alt="Sri Raghava Biotech"
                  className="h-9 w-9 object-contain"
                />
              </div>
              <div>
                <h3 className="text-base font-bold tracking-wide">Sri Raghava Biotech</h3>
                <p className="text-xs text-sky-100">
                  Advancing Healthcare and Agriculture for a Better Tomorrow
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              {/* Website */}
              <a
                href="https://www.sriraghavabiotech.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Official Website"
                title="https://www.sriraghavabiotech.com/"
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-sky-100 hover:text-white transition"
              >
                <Globe className="w-4 h-4" />
              </a>
              {/* Instagram */}
              <a
                href="#"
                onClick={(e) => e.preventDefault()}
                aria-label="Instagram"
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-sky-100 hover:text-white transition"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>
              {/* Facebook */}
              <a
                href="#"
                onClick={(e) => e.preventDefault()}
                aria-label="Facebook"
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-sky-100 hover:text-white transition"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
              </a>
              {/* Twitter / X */}
              <a
                href="#"
                onClick={(e) => e.preventDefault()}
                aria-label="Twitter"
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-sky-100 hover:text-white transition"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" />
                </svg>
              </a>
              {/* LinkedIn */}
              <a
                href="#"
                onClick={(e) => e.preventDefault()}
                aria-label="LinkedIn"
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-sky-100 hover:text-white transition"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                  <rect x="2" y="9" width="4" height="12" />
                  <circle cx="4" cy="4" r="2" />
                </svg>
              </a>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <h4 className="text-sm font-bold text-emerald-300">Contact Us</h4>
            <a
              href="https://www.google.com/maps?q=17.4398889,78.5729722"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-2.5 text-sky-100 hover:text-white transition"
            >
              <MapPin className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <span>
                Sri Raghava Biotech PVT LTD. Plot No 34NP, 1st Floor, Vivekananda Nagar, Mallapur,
                Hyderabad, Medchal Malkajgiri, Telangana, 500076.
              </span>
            </a>
            <div className="flex items-center gap-2.5 text-sky-100">
              <Phone className="w-4 h-4 text-emerald-300 shrink-0" />
              <div className="flex flex-wrap gap-3">
                <a href="tel:+919705553738" className="hover:text-white transition">
                  +91 9705553738
                </a>
                <a href="tel:+919059993738" className="hover:text-white transition">
                  +91 9059993738
                </a>
              </div>
            </div>
            <a
              href="mailto:info@sriraghavabiotech.com"
              className="flex items-center gap-2.5 text-sky-100 hover:text-white transition"
            >
              <Mail className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>info@sriraghavabiotech.com</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
