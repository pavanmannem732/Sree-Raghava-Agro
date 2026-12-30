import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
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
  ChevronRight,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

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
      {/* Desktop Sidebar (Clean navigation without bottom profile box) */}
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
      </aside>

      {/* Right Column: Static Top Header + Main Content */}
      <div className="min-w-0 flex-1 flex flex-col">
        {/* Static Top Bar (Web + Android) with Top-Right Profile Pill */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-4 md:px-6 py-2.5 flex items-center justify-between gap-3">
          {/* Mobile Brand */}
          <div className="flex md:hidden items-center gap-2.5">
            <img
              src="/sri-raghava-logo.png"
              alt="Sri Raghava Biotech"
              className="h-9 w-9 object-contain"
            />
            <div>
              <div className="text-sm font-bold text-[#005A9C] leading-tight">Sri Raghava</div>
              <div className="text-[11px] text-slate-500 truncate max-w-[140px]">
                {user.dealer_name || "Admin Portal"}
              </div>
            </div>
          </div>

          {/* Desktop subtle tagline on left */}
          <div className="hidden md:block text-xs font-medium text-slate-500">
            Sri Raghava Biotech Private Limited •{" "}
            <span className="text-[#005A9C] font-semibold">
              {isAdmin ? "Head Office" : user.dealer_name}
            </span>
          </div>

          {/* Top-Right Profile Chip + Sign Out */}
          <div className="flex items-center gap-2 ml-auto">
            <Link
              to="/profile"
              title="Open Profile Dashboard"
              className="flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full border border-slate-200 bg-slate-50/80 hover:bg-sky-50 hover:border-[#005A9C] transition group"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#005A9C] to-[#00B884] text-white text-xs font-bold flex items-center justify-center shrink-0">
                {getInitials(user.full_name)}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <div className="text-xs font-bold text-slate-900 group-hover:text-[#005A9C]">
                  {user.full_name}
                </div>
                <div className="text-[10px] text-slate-500 capitalize">
                  {user.role.replace("_", " ")}
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#005A9C]" />
            </Link>

            <button
              onClick={handleLogout}
              className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-full transition"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="min-w-0 flex-1 pb-20 md:pb-8 p-4 md:p-6 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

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
