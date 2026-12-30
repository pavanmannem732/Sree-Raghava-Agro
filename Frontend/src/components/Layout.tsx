import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Receipt,
  BarChart3,
  ShieldCheck,
  Package,
  LogOut,
  Bell,
  History,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const isAdmin = user.role === "company_admin";

  const navItems = isAdmin
    ? [
        { to: "/", label: "Overview", icon: LayoutDashboard },
        { to: "/admin/dealers", label: "Dealers", icon: ShieldCheck },
        { to: "/admin/products", label: "Products", icon: Package },
        { to: "/farmers", label: "Farmers", icon: Users },
        { to: "/reports", label: "Reports", icon: BarChart3 },
        { to: "/admin/audit-logs", label: "Audit Logs", icon: History },
      ]
    : [
        { to: "/", label: "Home", icon: LayoutDashboard },
        { to: "/farmers", label: "Farmers", icon: Users },
        { to: "/ledger", label: "Ledger", icon: Receipt },
        { to: "/alerts", label: "Alerts", icon: Bell },
        { to: "/reports", label: "Reports", icon: BarChart3 },
      ];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:sticky md:top-0 md:h-screen bg-white border-r border-slate-200 shrink-0">
        <div className="p-4 border-b border-slate-100 flex items-center gap-3">
          <img
            src="/sri-raghava-logo.png"
            alt="Sri Raghava Biotech"
            className="h-11 w-11 object-contain rounded"
          />
          <div>
            <div className="text-sm font-bold text-[#005A9C] leading-tight">Sri Raghava</div>
            <div className="text-[11px] font-medium text-[#00B884]">
              {isAdmin ? "Company Admin Portal" : "Dealer Credit App"}
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? "bg-[#005A9C] text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100"
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100">
          <div className="text-xs font-semibold text-slate-800 truncate">{user.full_name}</div>
          <div className="text-[11px] text-slate-500 truncate">
            {user.dealer_name || "Head Office"} • {user.role.replace("_", " ")}
          </div>
          <button
            onClick={handleLogout}
            className="mt-3 w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Top Header (Android + Mobile Web) */}
      <header className="md:hidden sticky top-0 z-20 bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img
            src="/sri-raghava-logo.png"
            alt="Sri Raghava Biotech"
            className="h-9 w-9 object-contain"
          />
          <div>
            <div className="text-sm font-bold text-[#005A9C] leading-tight">Sri Raghava</div>
            <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
              {user.dealer_name || "Admin Portal"}
            </div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="p-2 text-slate-500 hover:text-red-600 rounded-lg"
          title="Sign Out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </header>

      {/* Main Content */}
      <main className="min-w-0 flex-1 pb-20 md:pb-8 p-4 md:p-6 max-w-6xl w-full mx-auto">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation (Android-first) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-white border-t border-slate-200 flex justify-around py-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium ${
                  isActive ? "text-[#005A9C]" : "text-slate-500"
                }`
              }
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
