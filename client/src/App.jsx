import { Routes, Route, Navigate } from "react-router-dom";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import Review from "./pages/Review";
import ControlRoom from "./pages/ControlRoom";
import CitizenTriage from "./pages/CitizenTriage";

const Placeholder = ({ name }) => (
  <div className="grid min-h-screen place-items-center bg-paper text-ink-soft/60">{name} — coming next</div>
);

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
      <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
      <Route path="/citizen" element={<CitizenTriage />} />
      <Route path="/citizen/report" element={<Placeholder name="Citizen complaint form" />} />
      <Route path="/public-response" element={<Placeholder name="Public response times" />} />
      <Route path="/track" element={<Placeholder name="Track case" />} />
      <Route path="/calltaker" element={<RequireAuth><Placeholder name="Call-taker workspace" /></RequireAuth>} />
      <Route path="/review/:caseId" element={<RequireAuth><Review /></RequireAuth>} />
      <Route path="/control" element={<RequireAuth><ControlRoom /></RequireAuth>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}