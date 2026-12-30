import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { apiRequest } from "../api/client";
import { BrandLoader } from "../components/BrandLoader";
import { Pagination } from "../components/Pagination";

interface AuditLogItem {
  id: string;
  actor_name: string | null;
  actor_role: string | null;
  entity_type: string;
  entity_id: string | null;
  action: string;
  details: Record<string, any> | null;
  created_at: string;
}

const PAGE_SIZE = 10;

const ACTION_LABELS: Record<string, string> = {
  record_payment: "Recorded Payment",
  create_credit_sale: "Created Credit Sale",
  create_farmer: "Registered Farmer",
  update_farmer_mobile: "Updated Farmer Mobile",
  login_pin: "Signed In (PIN)",
  login_otp: "Signed In (OTP)",
  change_pin: "Changed PIN",
  create_dealer: "Added Dealer",
  update_dealer_status: "Updated Dealer Status",
  create_user: "Created User",
  create_product: "Added Product",
  update_product: "Updated Product",
};

function formatAction(action: string): string {
  if (ACTION_LABELS[action]) return ACTION_LABELS[action];
  return action
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDetails(action: string, details: Record<string, any> | null): string {
  if (!details || Object.keys(details).length === 0) return "-";

  if (action === "record_payment") {
    const parts: string[] = [];
    if (details.payment_code) parts.push(details.payment_code);
    if (details.amount) parts.push(`₹${Number(details.amount).toLocaleString("en-IN")}`);
    if (details.method) parts.push(`via ${String(details.method).toUpperCase()}`);
    return parts.join(" • ") || "-";
  }

  if (action === "create_credit_sale") {
    const parts: string[] = [];
    if (details.transaction_code) parts.push(details.transaction_code);
    if (details.total_amount) parts.push(`₹${Number(details.total_amount).toLocaleString("en-IN")}`);
    return parts.join(" • ") || "-";
  }

  if (action === "create_farmer") {
    const parts: string[] = [];
    if (details.farmer_code) parts.push(details.farmer_code);
    if (details.mobile) parts.push(`Mobile: ${details.mobile}`);
    return parts.join(" • ") || "-";
  }

  if (action === "update_farmer_mobile") {
    const parts: string[] = [];
    if (details.farmer_code) parts.push(details.farmer_code);
    if (details.old_mobile && details.new_mobile) {
      parts.push(`${details.old_mobile} → ${details.new_mobile}`);
    }
    if (details.otp_verified) parts.push("OTP Verified");
    if (details.verification_note) parts.push(`Note: ${details.verification_note}`);
    return parts.join(" • ") || "-";
  }

  if (action === "update_dealer_status" && details.status) {
    return `Status → ${String(details.status).replace(/\b\w/g, (c) => c.toUpperCase())}`;
  }

  if ((action === "login_pin" || action === "login_otp") && details.mobile) {
    return `Mobile: ${details.mobile}`;
  }

  // Generic human-readable fallback (hide internal *_id UUID fields)
  const readable = Object.entries(details)
    .filter(([k, v]) => !k.endsWith("_id") && v !== null && v !== undefined && v !== "")
    .map(([k, v]) => `${k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}: ${v}`);

  return readable.length > 0 ? readable.join(" • ") : "-";
}

export function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<AuditLogItem[]>("/api/v1/admin/audit-logs?limit=250")
      .then(setLogs)
      .finally(() => setLoading(false));
  }, []);

  const filtered = logs.filter((l) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const summary = formatDetails(l.action, l.details).toLowerCase();
    return (
      (l.actor_name || "").toLowerCase().includes(q) ||
      (l.actor_role || "").toLowerCase().includes(q) ||
      l.entity_type.toLowerCase().includes(q) ||
      formatAction(l.action).toLowerCase().includes(q) ||
      summary.includes(q)
    );
  });

  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Audit Logs</h1>
        <p className="text-xs text-slate-500">
          Immutable trail of who created or changed each record and when
        </p>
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
          placeholder="Search by actor, role, entity, action, or bill/payment code"
          className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#005A9C]"
        />
      </div>

      {loading ? (
        <BrandLoader label="Loading audit logs..." />
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-sm text-slate-500">
          No audit logs found.
        </div>
      ) : (
        <>
          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-xs text-left whitespace-nowrap">
              <thead className="bg-[#005A9C] text-white">
                <tr>
                  <th className="px-4 py-2.5">Timestamp</th>
                  <th className="px-4 py-2.5">Actor</th>
                  <th className="px-4 py-2.5">Role</th>
                  <th className="px-4 py-2.5">Entity</th>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 text-slate-500">
                      {new Date(l.created_at).toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">
                      {l.actor_name || "System"}
                    </td>
                    <td className="px-4 py-2.5 capitalize text-slate-600">
                      {(l.actor_role || "-").replace("_", " ")}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-[#005A9C] capitalize">
                      {l.entity_type.replace(/_/g, " ")}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-medium">
                        {formatAction(l.action)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-700 font-medium">
                      {formatDetails(l.action, l.details)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            totalItems={filtered.length}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
