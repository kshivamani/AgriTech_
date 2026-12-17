import { useCallback, useEffect, useState } from "react";
import { AlertCircle, ArrowDownRight, ArrowUpRight, BadgeDollarSign, BarChart3, Boxes, ChevronDown, CircleCheck, ClipboardList, MapPin, PackageCheck, ShieldCheck, Trash2, Users, X } from "lucide-react";
import { api, money, titleCase } from "../api";

const sections = [
  { id: "users", label: "People", icon: Users },
  { id: "products", label: "Products", icon: Boxes },
  { id: "orders", label: "Orders", icon: ClipboardList },
  { id: "land", label: "Land", icon: MapPin },
  { id: "complaints", label: "Complaints", icon: AlertCircle }
];

export default function Admin() {
  const [data, setData] = useState({ summary: null, users: [], products: [], orders: [], land: [], complaints: [] });
  const [section, setSection] = useState("users");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const load = useCallback(async () => {
    setError("");
    try {
      const endpoints = ["/admin/summary", "/admin/users", "/admin/products", "/admin/orders", "/admin/land", "/admin/complaints"];
      const results = await Promise.all(endpoints.map((path) => api(path)));
      setData({ summary: results[0], users: results[1], products: results[2], orders: results[3], land: results[4], complaints: results[5] });
    } catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const updateUser = async (id, updates) => {
    setBusy(id);
    try {
      await api(`/admin/users/${id}`, { method: "PATCH", body: JSON.stringify(updates) });
      await load();
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(""); }
  };
  const updateComplaint = async (id, status) => {
    setBusy(id);
    try {
      await api(`/admin/complaints/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
      await load();
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(""); }
  };
  const removeProduct = async (product) => {
    if (!window.confirm(`Permanently remove "${product.name}"?`)) return;
    try { await api(`/admin/products/${product._id}`, { method: "DELETE" }); await load(); }
    catch (requestError) { setError(requestError.message); }
  };
  const removeLand = async (listing) => {
    if (!window.confirm(`Remove "${listing.title}" from listings?`)) return;
    try { await api(`/land/${listing._id}`, { method: "DELETE" }); await load(); }
    catch (requestError) { setError(requestError.message); }
  };
  const summary = data.summary || {};
  const renderContent = () => {
    if (section === "users") return <div className="table-scroll"><table className="admin-table"><thead><tr><th>MEMBER</th><th>ROLE</th><th>LOCATION</th><th>JOINED</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>{data.users.map((person) => <tr key={person._id}><td><div className="admin-person"><span className="avatar">{person.name?.slice(0, 1)}</span><span><strong>{person.name}</strong><small>{person.email}</small></span></div></td><td><select className="table-select" value={person.role} disabled={busy === person._id} onChange={(event) => updateUser(person._id, { role: event.target.value })}>{["customer", "farmer", "landowner", "admin"].map((role) => <option key={role} value={role}>{titleCase(role)}</option>)}</select></td><td>{person.location || "—"}</td><td>{new Date(person.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</td><td><span className={`status-badge ${person.active ? "status-delivered" : "status-cancelled"}`}>{person.active ? "Active" : "Inactive"}</span></td><td><button className={`button button-small ${person.active ? "button-quiet" : "button-outline"}`} disabled={busy === person._id} onClick={() => updateUser(person._id, { active: !person.active })}>{person.active ? "Deactivate" : "Reactivate"}</button></td></tr>)}</tbody></table>{data.users.length === 0 && <div className="table-empty">No members found.</div>}</div>;
    if (section === "products") return <div className="table-scroll"><table><thead><tr><th>PRODUCT</th><th>GROWER</th><th>PRICE</th><th>QUANTITY</th><th>LISTED</th><th>ACTION</th></tr></thead><tbody>{data.products.map((item) => <tr key={item._id}><td><strong>{item.name}</strong><small className="table-subline">{item.category}</small></td><td>{item.farmer?.name || "—"}</td><td className="table-price">{money(item.price)} / {item.unit}</td><td>{item.quantity} {item.unit}</td><td>{new Date(item.createdAt).toLocaleDateString()}</td><td><button className="icon-btn danger-icon" title="Remove product" aria-label={`Remove ${item.name}`} onClick={() => removeProduct(item)}><Trash2 size={16} /></button></td></tr>)}</tbody></table>{data.products.length === 0 && <div className="table-empty">No listed products.</div>}</div>;
    if (section === "orders") return <div className="table-scroll"><table><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>ITEMS</th><th>TOTAL</th><th>STATUS</th><th>DATE</th></tr></thead><tbody>{data.orders.map((order) => <tr key={order._id}><td><span className="order-id">#{order._id.slice(-6).toUpperCase()}</span></td><td>{order.customer?.name || "—"}</td><td>{order.items.length} products</td><td className="table-price">{money(order.total)}</td><td><span className={`status-badge status-${order.status}`}>{titleCase(order.status)}</span></td><td>{new Date(order.createdAt).toLocaleDateString()}</td></tr>)}</tbody></table>{data.orders.length === 0 && <div className="table-empty">No orders yet.</div>}</div>;
    if (section === "land") return <div className="table-scroll"><table><thead><tr><th>LISTING</th><th>OWNER</th><th>LOCATION</th><th>SIZE</th><th>MONTHLY</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>{data.land.map((item) => <tr key={item._id}><td><strong>{item.title}</strong></td><td>{item.owner?.name || "—"}</td><td>{item.location}</td><td>{item.acres} ac</td><td className="table-price">{money(item.pricePerMonth)}</td><td><span className={`status-badge ${item.available ? "status-delivered" : "status-cancelled"}`}>{item.available ? "Available" : "Leased"}</span></td><td><button className="icon-btn danger-icon" title="Remove listing" aria-label={`Remove ${item.title}`} onClick={() => removeLand(item)}><Trash2 size={16} /></button></td></tr>)}</tbody></table>{data.land.length === 0 && <div className="table-empty">No land listings.</div>}</div>;
    return <div className="table-scroll"><table><thead><tr><th>SUBJECT</th><th>SUBMITTED BY</th><th>MESSAGE</th><th>SUBMITTED</th><th>STATUS</th></tr></thead><tbody>{data.complaints.map((complaint) => <tr key={complaint._id}><td><strong>{complaint.subject}</strong></td><td>{complaint.submittedBy?.name || "—"}<small className="table-subline">{complaint.submittedBy?.email}</small></td><td className="complaint-message">{complaint.message}</td><td>{new Date(complaint.createdAt).toLocaleDateString()}</td><td><select className="table-select" value={complaint.status} disabled={busy === complaint._id} onChange={(event) => updateComplaint(complaint._id, event.target.value)}>{["open", "in_review", "resolved"].map((status) => <option key={status} value={status}>{titleCase(status)}</option>)}</select></td></tr>)}</tbody></table>{data.complaints.length === 0 && <div className="table-empty">All clear. No complaints to review.</div>}</div>;
  };

  if (loading) return <div className="loading-inline"><span className="loader" /> Loading platform overview...</div>;
  return <div className="admin-page">
    <div className="page-heading-row"><div><div className="eyebrow"><span /> PLATFORM STEWARDSHIP</div><h1>A healthier marketplace, together.</h1><p>Thoughtful oversight helps this community take root and thrive.</p></div><div className="admin-shield"><ShieldCheck size={18} /> ADMIN</div></div>
    {error && <div className="inline-notice error-notice"><span>{error}</span><button aria-label="Dismiss error" onClick={() => setError("")}><X size={15} /></button></div>}
    <div className="admin-stats">
      <article className="admin-stat"><span className="admin-stat-icon green"><Users size={19} /></span><small>COMMUNITY MEMBERS</small><strong>{summary.users ?? 0}</strong><span>Growing together</span></article>
      <article className="admin-stat"><span className="admin-stat-icon orange"><PackageCheck size={19} /></span><small>MARKET ORDERS</small><strong>{summary.orders ?? 0}</strong><span>Orders from the field</span></article>
      <article className="admin-stat"><span className="admin-stat-icon blue"><BadgeDollarSign size={19} /></span><small>GROSS MARKET SALES</small><strong>{money(summary.revenue)}</strong><span>Across all orders</span></article>
      <article className="admin-stat"><span className="admin-stat-icon purple"><AlertCircle size={19} /></span><small>OPEN COMPLAINTS</small><strong>{summary.complaints ?? 0}</strong><span>Ready for review</span></article>
    </div>
    <section className="admin-activity-grid">
      <article className="panel admin-chart-panel"><div className="panel-heading"><div><span className="panel-kicker">PLATFORM ACTIVITY</span><h2>A growing marketplace</h2></div><span className="activity-period"><BarChart3 size={14} /> 7 days</span></div>
        <div className="admin-chart-summary"><strong>{summary.products ?? 0}</strong><span>active product listings</span><span className="chart-trend"><ArrowUpRight size={14} /> {summary.landListings ?? 0} land opportunities</span></div>
        <div className="chart-wrap admin-chart"><div className="chart-y-labels"><span>100</span><span>75</span><span>50</span><span>25</span><span>0</span></div><div className="chart-plot"><div className="chart-gridlines"><i /><i /><i /><i /><i /></div><div className="chart-bars">{["M", "T", "W", "T", "F", "S", "S"].map((day, index) => { const activity = summary.activity || []; const row = activity[index]; const highest = Math.max(...activity.map((item) => item.sales), 1); const height = row ? Math.max(12, Math.round(row.sales / highest * 91)) : [34, 52, 45, 70, 50, 84, 64][index]; return <div className="chart-bar-col" key={index}><div className={`chart-bar ${index === 5 ? "bar-highlight" : ""}`} style={{ height: `${height}%` }} title={row ? `${row.orders} orders · ${money(row.sales)}` : "No orders"} /><span>{day}</span></div>; })}</div></div></div>
      </article>
      <article className="admin-insight-card"><div className="insight-mark"><CircleCheck size={21} /></div><span className="panel-kicker">A COMMUNITY TAKING ROOT</span><h2>Small farms.<br />Big impact.</h2><p>Every connection on AgriTech brings a grower, a buyer, and a better food system a little closer.</p><div className="insight-bottom"><span><ArrowDownRight size={15} /> Built on trust, grown together.</span><Sprout size={24} /></div></article>
    </section>
    <section className="panel admin-management"><div className="panel-heading"><div><span className="panel-kicker">TAKE CARE OF THE DETAILS</span><h2>Manage your community</h2></div><span className="admin-record-count">{data[section].length} records <ChevronDown size={14} /></span></div>
      <div className="admin-tabs">{sections.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => setSection(id)} className={section === id ? "admin-tab admin-tab-active" : "admin-tab"}><Icon size={16} />{label}{id === "complaints" && summary.complaints > 0 && <i>{summary.complaints}</i>}</button>)}</div>
      {renderContent()}
    </section>
  </div>;
}
