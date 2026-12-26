import { Routes, Route, Navigate } from "react-router-dom";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import MyCases from "./pages/MyCases";
import NewReport from "./pages/NewReport";
import Draft from "./pages/Draft";
import ControlRoom from "./pages/ControlRoom";
import Report from "./pages/Report";
import ReportWhere from "./pages/ReportWhere";
import ReportConfirm from "./pages/ReportConfirm";
import PublicTrack from "./pages/PublicTrack";
import PublicResponse from "./pages/PublicResponse";

function RequireAuth({ children }) {
  const token = localStorage.getItem("hp_token");
  return token ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Citizen flow — no login */}
      <Route path="/report" element={<Report />} />
      <Route path="/report/where" element={<ReportWhere />} />
      <Route path="/report/confirm" element={<ReportConfirm />} />
      <Route path="/track" element={<PublicTrack />} />
      <Route path="/public-response" element={<PublicResponse />} />

      {/* Logged-in citizen */}
      <Route path="/my-reports" element={<RequireAuth><MyCases /></RequireAuth>} />

      {/* Police flow */}
      <Route path="/my-cases" element={<RequireAuth><MyCases /></RequireAuth>} />
      <Route path="/new" element={<RequireAuth><NewReport /></RequireAuth>} />
      <Route path="/draft/:caseId" element={<RequireAuth><Draft /></RequireAuth>} />

      {/* Control room / supervisor */}
      <Route path="/control" element={<RequireAuth><ControlRoom /></RequireAuth>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}