import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { ReactNode, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useAuth } from "../auth/AuthContext";
import { Icon, IconName } from "./icons";

const ADMIN_NAV: { to: string; label: string; ico: IconName; end?: boolean }[] = [
  { to: "/admin", label: "Overview", ico: "overview", end: true },
  { to: "/admin/materials", label: "Materials & AI", ico: "materials" },
  { to: "/admin/courses", label: "Courses & Review", ico: "courses" },
  { to: "/admin/analytics", label: "Analytics", ico: "analytics" },
  { to: "/admin/audit", label: "Audit log", ico: "audit" },
];
const LEARNER_NAV: { to: string; label: string; ico: IconName; end?: boolean }[] = [
  { to: "/catalog", label: "Explore", ico: "catalog" },
  { to: "/learning", label: "My Learning", ico: "learning" },
  { to: "/certificates", label: "Certificates", ico: "certificates" },
];

const EASE = [0.22, 1, 0.36, 1] as const;

function LogoMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M12 2L22 8.5V15.5L12 22L2 15.5V8.5L12 2Z" fill="currentColor" opacity="0.28" />
      <path d="M12 6L18 10V15L12 19L6 15V10L12 6Z" fill="currentColor" />
    </svg>
  );
}

/** Account control in the far-right of the bar, Coursera-style: avatar button
 *  that opens a small card with the identity and the sign-out action. */
function AccountMenu() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const initials = (user?.full_name || user?.email || "?").slice(0, 2).toUpperCase();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="acct">
      {open && <div className="acct-backdrop" onClick={() => setOpen(false)} />}
      <button
        className="acct-trigger"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="avatar">{initials}</span>
        <span className="acct-caret">▼</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className="acct-menu"
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.16, ease: EASE }}
          >
            <div className="acct-menu-head">
              <div className="acct-menu-name">{user?.full_name || user?.email}</div>
              <div className="small muted">{user?.email}</div>
            </div>
            <button
              className="acct-menu-item"
              role="menuitem"
              onClick={() => { setOpen(false); logout(); nav("/login"); }}
            >
              <Icon name="logout" /> Sign out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Layout({ title, children }: { title: string; children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();
  const isAdmin = user?.role === "admin";
  const items = isAdmin ? ADMIN_NAV : LEARNER_NAV;

  return (
    <div className="app">
      <header className="appbar">
        <div className="appbar-inner">
          <NavLink to={isAdmin ? "/admin" : "/catalog"} className="brand" style={{ textDecoration: "none" }}>
            <div className="brand-mark"><LogoMark /></div>
            <div>
              <div className="brand-name">Defense AI LMS</div>
              <div className="brand-sub">Training &amp; Simulation</div>
            </div>
          </NavLink>

          <nav className="navtabs">
            {items.map((it) => (
              <NavLink
                key={it.to}
                to={it.to}
                end={it.end}
                className={({ isActive }) => `navtab ${isActive ? "active" : ""}`}
              >
                {({ isActive }) => (
                  <>
                    <Icon name={it.ico} />
                    <span>{it.label}</span>
                    {isActive && (
                      <motion.span
                        className="navtab-underline"
                        layoutId="navtab-underline"
                        transition={{ type: "spring", stiffness: 480, damping: 38 }}
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="appbar-spacer" />

          <div className="appbar-right">
            <span className={`badge ${isAdmin ? "badge-blue" : "badge-green"}`}>
              {isAdmin ? "Admin" : "Learner"}
            </span>
            <AccountMenu />
          </div>
        </div>
      </header>

      {/* Breadcrumb strip rather than a second title bar — the page supplies its
          own H1, so repeating it here would just be noise. */}
      <div className="subbar">
        <div className="subbar-inner">
          <nav className="crumbs" aria-label="Breadcrumb">
            <NavLink to={isAdmin ? "/admin" : "/catalog"}>{isAdmin ? "Administration" : "Learning"}</NavLink>
            <span className="crumb-sep">/</span>
            <span className="crumb-current">{title}</span>
          </nav>
          <span className="badge badge-gray">POC demo</span>
        </div>
      </div>

      <main className="main">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            className="content"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: EASE }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
