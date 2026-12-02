import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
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

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RoleSelectPage />} />
        <Route path="/login/worker" element={<WorkerLoginPage />} />
        <Route path="/login/manager" element={<ManagerLoginPage />} />

        {/* Çalışan axını */}
        <Route path="/worker/live" element={<LiveControlPage />} />
        <Route path="/worker/decision" element={<DecisionScreenPage />} />
        <Route path="/worker/history" element={<EntryHistoryPage />} />
        <Route path="/worker/profile" element={<ProfilePage />} />

        {/* Yönetici axını */}
        <Route path="/manager/overview" element={<ManagerOverviewPage />} />
        <Route path="/manager/analytics" element={<HseAnalyticsPage />} />
        <Route path="/manager/reports" element={<ReportingPage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}