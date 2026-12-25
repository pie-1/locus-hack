import { Link, useNavigate } from "react-router-dom";
import Button from "../ui/Button";

export default function Nav() {
  const nav = useNavigate();
  const token = localStorage.getItem("hp_token");
  const user = (() => {
    try { return JSON.parse(localStorage.getItem("hp_user") || "null"); } catch { return null; }
  })();

  function logout() {
    localStorage.removeItem("hp_token");
    localStorage.removeItem("hp_user");
    nav("/login");
  }

  const homeForRole =
    user?.role === "calltaker" ? "/calltaker" : user?.role === "supervisor" ? "/supervisor" : "/inbox";

  return (
    <header className="sticky top-0 z-40 border-b border-navy/5 glass">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5">
        <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight text-navy">
          <span className="relative inline-flex h-6 w-6 items-center justify-center rounded-md bg-navy">
            <span className="h-2 w-2 rounded-full bg-gold" />
          </span>
          Hello Police
        </Link>

        <nav className="flex items-center gap-1 text-sm">
          <Link to="/citizen" className="rounded-md px-3 py-1.5 text-slate-ink/70 hover:bg-navy/5 hover:text-navy transition-colors">
            Report
          </Link>
          <Link to="/public-response" className="rounded-md px-3 py-1.5 text-slate-ink/70 hover:bg-navy/5 hover:text-navy transition-colors">
            Response times
          </Link>
          {token ? (
            <>
              <Link to={homeForRole} className="rounded-md px-3 py-1.5 text-slate-ink/70 hover:bg-navy/5 hover:text-navy transition-colors">
                Workspace
              </Link>
              <Button variant="ghost" size="sm" onClick={logout}>
                Sign out
              </Button>
            </>
          ) : (
            <Link to="/login" className="ml-1">
              <Button variant="navy" size="sm">Officer login</Button>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}