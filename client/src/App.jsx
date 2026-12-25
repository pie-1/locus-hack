import { Routes, Route, Navigate } from "react-router-dom";
import Landing from "./pages/Landing";
import Login from "./pages/Login";

function RequireAuth({ children }) {
  const token = localStorage.getItem("hp_token");
  return token ? children : <Navigate to="/login" replace />;
}

const Stub = ({ name }) => (
  <div className="grid min-h-screen place-items-center bg-paper text-navy">{name} — coming next</div>
);

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/citizen" element={<Stub name="Citizen form" />} />
      <Route path="/track" element={<Stub name="Track case" />} />
      <Route path="/public-response" element={<Stub name="Public response times" />} />
      <Route path="/calltaker" element={<RequireAuth><Stub name="Call-taker workspace" /></RequireAuth>} />
      <Route path="/review/:caseId" element={<RequireAuth><Stub name="Review screen" /></RequireAuth>} />
      <Route path="/inbox" element={<RequireAuth><Stub name="Station inbox" /></RequireAuth>} />
      <Route path="/supervisor" element={<RequireAuth><Stub name="Supervisor board" /></RequireAuth>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}