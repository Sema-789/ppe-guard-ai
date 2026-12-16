import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { getAuthSession } from "./api/client";
import RoleSelectPage from "./pages/RoleSelectPage";
import WorkerLoginPage from "./pages/WorkerLoginPage";
import ManagerLoginPage from "./pages/ManagerLoginPage";
import LiveControlPage from "./pages/LiveControlPage";
import DecisionScreenPage from "./pages/DecisionScreenPage";
import EntryHistoryPage from "./pages/EntryHistoryPage";
import ProfilePage from "./pages/ProfilePage";
import ManagerOverviewPage from "./pages/ManagerOverviewPage";
import HseAnalyticsPage from "./pages/HseAnalyticsPage";
import ReportingPage from "./pages/ReportingPage";

function RequireRole({ requiredRole, loginPath, children }) {
  const { user, role } = getAuthSession();
  const currentRole = String(user?.role || role || "").toLowerCase();

  if (!user || currentRole !== requiredRole) {
    return <Navigate to={loginPath} replace />;
  }

  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RoleSelectPage />} />
        <Route path="/login/worker" element={<WorkerLoginPage />} />
        <Route path="/login/manager" element={<ManagerLoginPage />} />

        {/* Çalışan axını */}
        <Route
          path="/worker/live"
          element={
            <RequireRole requiredRole="worker" loginPath="/login/worker">
              <LiveControlPage />
            </RequireRole>
          }
        />
        <Route
          path="/worker/decision"
          element={
            <RequireRole requiredRole="worker" loginPath="/login/worker">
              <DecisionScreenPage />
            </RequireRole>
          }
        />
        <Route
          path="/worker/history"
          element={
            <RequireRole requiredRole="worker" loginPath="/login/worker">
              <EntryHistoryPage />
            </RequireRole>
          }
        />
        <Route
          path="/worker/profile"
          element={
            <RequireRole requiredRole="worker" loginPath="/login/worker">
              <ProfilePage />
            </RequireRole>
          }
        />

        {/* Yönetici axını */}
        <Route
          path="/manager/overview"
          element={
            <RequireRole requiredRole="admin" loginPath="/login/manager">
              <ManagerOverviewPage />
            </RequireRole>
          }
        />
        <Route
          path="/manager/analytics"
          element={
            <RequireRole requiredRole="admin" loginPath="/login/manager">
              <HseAnalyticsPage />
            </RequireRole>
          }
        />
        <Route
          path="/manager/reports"
          element={
            <RequireRole requiredRole="admin" loginPath="/login/manager">
              <ReportingPage />
            </RequireRole>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}