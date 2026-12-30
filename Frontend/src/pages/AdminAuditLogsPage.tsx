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

const PAGE_SIZE = 15;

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
    return (
      (l.actor_name || "").toLowerCase().includes(q) ||
      (l.actor_role || "").toLowerCase().includes(q) ||
      l.entity_type.toLowerCase().includes(q) ||
      l.action.toLowerCase().includes(q) ||
      JSON.stringify(l.details || {}).toLowerCase().includes(q)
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
          placeholder="Search by actor, role, entity (farmer, credit_sale, payment, dealer), or action"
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
            <table className="w-full text-xs text-left">
              <thead className="bg-[#005A9C] text-white">
                <tr>
                  <th className="px-4 py-2.5">Timestamp</th>
                  <th className="px-4 py-2.5">Actor</th>
                  <th className="px-4 py-2.5">Role</th>
                  <th className="px-4 py-2.5">Entity</th>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-2.5 whitespace-nowrap text-slate-500">
                      {new Date(l.created_at).toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">
                      {l.actor_name || "System"}
                    </td>
                    <td className="px-4 py-2.5 capitalize text-slate-600">
                      {(l.actor_role || "-").replace("_", " ")}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-[#005A9C]">{l.entity_type}</td>
                    <td className="px-4 py-2.5">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-medium">
                        {l.action}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-500 max-w-xs truncate">
                      {l.details ? JSON.stringify(l.details) : "-"}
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
