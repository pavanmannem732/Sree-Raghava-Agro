import { useEffect, useState } from "react";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { BrandLoader } from "../components/BrandLoader";
import { Pagination } from "../components/Pagination";

const PAGE_SIZE = 15;

export function ReportsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "company_admin";
  const [tab, setTab] = useState<"overdue" | "farmers" | "collections" | "products" | "dealers">(
    isAdmin ? "dealers" : "overdue"
  );
  const [rows, setRows] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setPage(1);
    const endpointMap: Record<string, string> = {
      dealers: "/api/v1/reports/dealer-wise",
      farmers: "/api/v1/reports/farmer-wise",
      overdue: "/api/v1/reports/overdue",
      collections: "/api/v1/reports/collections?period=daily",
      products: "/api/v1/reports/product-wise",
    };
    apiRequest<any[]>(endpointMap[tab])
      .then(setRows)
      .finally(() => setLoading(false));
  }, [tab]);

  const tabs = isAdmin
    ? [
        { id: "dealers", label: "Dealer-wise" },
        { id: "farmers", label: "Farmer-wise" },
        { id: "overdue", label: "Overdue Accounts" },
        { id: "collections", label: "Collections" },
        { id: "products", label: "Product-wise" },
      ]
    : [
        { id: "overdue", label: "Overdue Accounts" },
        { id: "farmers", label: "Farmer-wise" },
        { id: "collections", label: "Daily Collections" },
        { id: "products", label: "Product-wise" },
      ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Reports</h1>
        <p className="text-xs text-slate-500">Credit exposure, overdue accounts, and collections</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold ${
              tab === t.id
                ? "bg-[#005A9C] text-white"
                : "bg-white border border-slate-200 text-slate-700"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        {loading ? (
          <BrandLoader label="Loading report..." />
        ) : rows.length === 0 ? (
          <div className="p-6 text-sm text-slate-500 text-center">No data available for this report.</div>
        ) : (
          <table className="w-full text-xs text-left">
            <thead className="bg-[#005A9C] text-white">
              <tr>
                {Object.keys(rows[0]).map((col) => (
                  <th key={col} className="px-4 py-2.5 capitalize whitespace-nowrap">
                    {col.replace(/_/g, " ")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((r, idx) => (
                <tr key={idx}>
                  {Object.values(r).map((val: any, cIdx) => (
                    <td key={cIdx} className="px-4 py-2.5 whitespace-nowrap text-slate-700">
                      {val === null || val === undefined ? "-" : String(val)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {!loading && (
        <Pagination page={page} pageSize={PAGE_SIZE} totalItems={rows.length} onPageChange={setPage} />
      )}
    </div>
  );
}
