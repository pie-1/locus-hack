import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import Button from "../ui/Button";

const LINKS = [
  { to: "/citizen", label: "Find the right department" },
  { to: "/public-response", label: "Response times" },
];

export default function Navbar() {
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const token = localStorage.getItem("hp_token");
  const user = (() => { try { return JSON.parse(localStorage.getItem("hp_user") || "null"); } catch { return null; } })();

  function logout() {
    localStorage.removeItem("hp_token");
    localStorage.removeItem("hp_user");
    nav("/login");
  }

  const homeFor =
    user?.role === "calltaker" ? "/calltaker" :
    user?.role === "citizen" ? "/profile" :
    "/control";

  const link = "text-[15px] text-ink-soft/80 transition-colors hover:text-leaf";
  const active = ({ isActive }) => `${link} ${isActive ? "!text-navy font-medium" : ""}`;

  return (
    <header className="sticky top-0 z-40 border-b border-navy/6 bg-paper/95 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-[1240px] items-center justify-between px-6 md:px-8">
        <div className="flex items-center gap-9">
          <Link to="/" className="flex items-center gap-2.5" aria-label="Hello Police home">
            <img src="/images/logo.png" alt="" className="h-8 w-8 object-contain" />
            <span className="font-serif text-[21px] font-semibold tracking-tight text-navy">Hello Police</span>
          </Link>
          <nav className="hidden items-center gap-7 md:flex" aria-label="Main">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} className={active}>{l.label}</NavLink>
            ))}
          </nav>
        </div>

        <div className="hidden items-center gap-4 md:flex">
          {token ? (
            <>
              <Link to={homeFor} className={link}>Workspace</Link>
              <Link to="/profile" className={link}>Profile</Link>
              <Button variant="outline" size="sm" onClick={logout}>Sign out</Button>
            </>
          ) : (
            <>
              <Link to="/login" className={link}>Sign in</Link>
              <Link to="/register"><Button variant="primary" size="sm">Sign up ↗</Button></Link>
            </>
          )}
        </div>

        <button
          className="grid h-10 w-10 place-items-center rounded-full border border-navy/10 md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Menu"
          aria-expanded={open}
        >
          <span className="block h-0.5 w-4 bg-navy shadow-[0_5px_0_#0b2559,0_-5px_0_#0b2559]" />
        </button>
      </div>

      {open && (
        <div className="border-t border-navy/6 bg-paper px-6 pb-5 md:hidden">
          <div className="flex flex-col gap-4 pt-4">
            {LINKS.map((l) => (
              <Link key={l.to} to={l.to} className={link} onClick={() => setOpen(false)}>{l.label}</Link>
            ))}
            {token ? (
              <>
                <Link to={homeFor} className={link} onClick={() => setOpen(false)}>Workspace</Link>
                <Link to="/profile" className={link} onClick={() => setOpen(false)}>Profile</Link>
                <button className={`${link} text-left`} onClick={logout}>Sign out</button>
              </>
            ) : (
              <>
                <Link to="/login" className={link} onClick={() => setOpen(false)}>Sign in</Link>
                <Link to="/register" className={link} onClick={() => setOpen(false)}>Sign up</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}