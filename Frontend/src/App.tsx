import React, { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { subscribeServiceUnavailable } from "./api/client";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { Layout } from "./components/Layout";
import { BrandLoader } from "./components/BrandLoader";
import { LoginPage } from "./pages/LoginPage";
import { DashboardPage } from "./pages/DashboardPage";
import { FarmersPage } from "./pages/FarmersPage";
import { FarmerProfilePage } from "./pages/FarmerProfilePage";
import { LedgerPage } from "./pages/LedgerPage";
import { AlertsPage } from "./pages/AlertsPage";
import { ReportsPage } from "./pages/ReportsPage";
import { AdminDealersPage } from "./pages/AdminDealersPage";
import { AdminProductsPage } from "./pages/AdminProductsPage";
import { AdminAuditLogsPage } from "./pages/AdminAuditLogsPage";
import { ProfilePage } from "./pages/ProfilePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ServiceUnavailablePage } from "./pages/ServiceUnavailablePage";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <BrandLoader fullScreen label="Loading..." />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AdminOnlyRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (user?.role !== "company_admin") return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function App() {
  const [serviceDown, setServiceDown] = useState(false);

  useEffect(() => {
    return subscribeServiceUnavailable(() => setServiceDown(true));
  }, []);

  if (serviceDown) {
    return (
      <ServiceUnavailablePage
        onRecovered={() => {
          setServiceDown(false);
          window.location.reload();
        }}
      />
    );
  }

  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="farmers" element={<FarmersPage />} />
            <Route path="farmers/:id" element={<FarmerProfilePage />} />
            <Route path="ledger" element={<LedgerPage />} />
            <Route path="alerts" element={<AlertsPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route
              path="admin/dealers"
              element={
                <AdminOnlyRoute>
                  <AdminDealersPage />
                </AdminOnlyRoute>
              }
            />
            <Route
              path="admin/products"
              element={
                <AdminOnlyRoute>
                  <AdminProductsPage />
                </AdminOnlyRoute>
              }
            />
            <Route
              path="admin/audit-logs"
              element={
                <AdminOnlyRoute>
                  <AdminAuditLogsPage />
                </AdminOnlyRoute>
              }
            />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
