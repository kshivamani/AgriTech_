import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Sprout, LayoutDashboard, ShoppingBasket, LandPlot, ClipboardList, Handshake,
  ShieldCheck, LogOut, Menu, X, Search, ChevronDown, Leaf
} from "lucide-react";
import { useApp } from "../App";

const links = [
  { to: "/", label: "Overview", icon: LayoutDashboard, roles: ["farmer", "customer", "landowner", "admin"] },
  { to: "/marketplace", label: "Marketplace", icon: ShoppingBasket, roles: ["farmer", "customer", "landowner", "admin"] },
  { to: "/land", label: "Land & leases", icon: LandPlot, roles: ["farmer", "landowner", "admin"] },
  { to: "/orders", label: "Orders", icon: ClipboardList, roles: ["farmer", "customer", "admin"] },
  { to: "/requests", label: "Lease requests", icon: Handshake, roles: ["farmer", "landowner", "admin"] },
  { to: "/admin", label: "Administration", icon: ShieldCheck, roles: ["admin"] }
];

export default function Layout({ children }) {
  const { user, signOut, cart } = useApp();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const pageName = links.find((link) => link.to === location.pathname)?.label || "My profile";

  return (
    <div className="app-shell">
      {open && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <NavLink to="/" className="brand" onClick={() => setOpen(false)}>
          <span className="brand-mark"><Sprout size={22} strokeWidth={2.2} /></span>
          <span>agri<span className="brand-light">tech</span><small>GROW TOGETHER</small></span>
          <button className="sidebar-close" aria-label="Close menu" onClick={(event) => { event.preventDefault(); setOpen(false); }}><X size={19} /></button>
        </NavLink>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav">
          {links.filter((link) => link.roles.includes(user.role)).map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === "/"} onClick={() => setOpen(false)} className={({ isActive }) => `nav-link ${isActive ? "nav-active" : ""}`}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
              {to === "/orders" && user.role === "customer" && cart.length > 0 && <span className="nav-count">{cart.reduce((sum, item) => sum + item.quantity, 0)}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="grow-card">
            <div className="grow-icon"><Leaf size={18} /></div>
            <strong>Good things grow here.</strong>
            <span>Every connection makes our food system stronger.</span>
          </div>
          <NavLink to="/profile" className="profile-link" onClick={() => setOpen(false)}>
            <span className="avatar">{user.name?.slice(0, 1).toUpperCase()}</span>
            <span className="profile-info"><strong>{user.name}</strong><small>{user.role}</small></span>
            <ChevronDown size={16} />
          </NavLink>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <button className="icon-btn menu-toggle" aria-label="Open menu" onClick={() => setOpen(true)}><Menu size={21} /></button>
          <div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>{pageName}</strong></div>
          <div className="topbar-actions">
            <NavLink to="/marketplace" className="topbar-search"><Search size={16} /><span>Explore the marketplace</span><kbd>↵</kbd></NavLink>
            {user.role === "customer" && <NavLink to="/marketplace" className="icon-btn cart-top" aria-label="Go to marketplace"><ShoppingBasket size={19} />{cart.length > 0 && <i />}</NavLink>}
            <NavLink to="/profile" className="top-avatar">{user.name?.slice(0, 1).toUpperCase()}</NavLink>
            <button className="icon-btn signout-btn" aria-label="Sign out" title="Sign out" onClick={signOut}><LogOut size={18} /></button>
          </div>
        </header>
        <div className="page-content">{children}</div>
        <footer className="footer"><span>© {new Date().getFullYear()} AgriTech</span><span>Rooted in community <span className="footer-heart">♥</span></span></footer>
      </main>
    </div>
  );
}
