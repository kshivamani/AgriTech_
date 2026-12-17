import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Check, Clock3, Handshake, MapPin, Sprout, X } from "lucide-react";
import { api, money, titleCase } from "../api";
import { useApp } from "../App";

export default function LeaseRequests() {
  const { user, notify } = useApp();
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try { setRequests(await api("/land/requests")); setError(""); }
    catch (requestError) { setError(requestError.message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const decide = async (request, status) => {
    setBusy(request._id);
    try {
      await api(`/land/requests/${request._id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      notify(`Lease request ${status}.`);
      await load();
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(""); }
  };
  const visible = filter === "all" ? requests : requests.filter((request) => request.status === filter);
  const tabs = ["all", "pending", "approved", "declined"];

  return <div className="requests-page">
    <div className="page-heading-row"><div><div className="eyebrow"><span /> GOOD GROUND, GOOD PEOPLE</div><h1>Growing new connections.</h1><p>{user.role === "landowner" ? "The next great growing story could start on your land." : "A good growing season starts with the right place."}</p></div></div>
    <div className="request-welcome"><div className="request-welcome-icon"><Handshake size={23} /></div><div><strong>{requests.filter((request) => request.status === "pending").length} conversations need a little tending</strong><span>{user.role === "landowner" ? "Review farmer requests and help good ideas take root." : "Landowners will respond here when your request is reviewed."}</span></div><div className="request-welcome-decoration"><Sprout size={44} /></div></div>
    <section className="panel requests-panel"><div className="panel-heading"><div><span className="panel-kicker">LAND CONNECTIONS</span><h2>Lease requests</h2></div><span className="order-count">{requests.length} {requests.length === 1 ? "request" : "requests"}</span></div>
      <div className="filter-tabs">{tabs.map((tab) => <button key={tab} className={filter === tab ? "filter-tab active-filter" : "filter-tab"} onClick={() => setFilter(tab)}>{titleCase(tab === "all" ? "All requests" : tab)}{tab === "pending" && requests.filter((request) => request.status === "pending").length > 0 && <span>{requests.filter((request) => request.status === "pending").length}</span>}</button>)}</div>
      {error && <div className="inline-notice error-notice">{error}<button onClick={() => setError("")} aria-label="Dismiss error"><X size={15} /></button></div>}
      {visible.length === 0 ? <div className="empty-state compact-empty"><div className="empty-icon"><Handshake size={24} /></div><strong>{filter === "all" ? "No lease requests yet" : `No ${filter} requests`}</strong><p>{user.role === "farmer" ? "When you request a field, you can follow the conversation here." : "When a farmer reaches out about your land, you'll find them here."}</p></div> :
        <div className="lease-request-list">{visible.map((request) => <article className="lease-request-card" key={request._id}>
          <div className="lease-request-icon"><Sprout size={19} /></div><div className="lease-request-content"><div className="lease-request-top"><div><span className="request-label">{user.role === "landowner" ? "FARMER INTERESTED IN YOUR LAND" : "YOUR LEASE REQUEST"}</span><h3>{request.land?.title || "Land listing"}</h3></div><span className={`status-badge status-${request.status}`}>{titleCase(request.status)}</span></div>
            <div className="lease-request-meta"><span><MapPin size={13} />{request.land?.location || "Location unavailable"}</span><span>{request.land?.acres} acres</span><span>{money(request.land?.pricePerMonth)}/month</span><span><Clock3 size={13} />{new Date(request.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span></div>
            <p className="lease-request-message">“{request.message || "Hello, I am interested in learning more about leasing your land."}”</p>
            <div className="lease-request-footer"><span>{user.role === "landowner" ? "From" : "Landowner"} <strong>{user.role === "landowner" ? request.farmer?.name || "Local farmer" : request.owner?.name || "Landowner"}</strong></span>
              {user.role === "landowner" && request.status === "pending" && <div className="request-actions"><button className="button button-quiet" onClick={() => decide(request, "declined")} disabled={busy === request._id}>Decline</button><button className="button button-primary button-small" onClick={() => decide(request, "approved")} disabled={busy === request._id}>{busy === request._id ? "Updating..." : "Approve request"} <ArrowRight size={14} /></button></div>}
              {request.status === "approved" && <span className="request-approved"><Check size={14} /> A new growing partnership</span>}
            </div>
          </div>
        </article>)}</div>}
    </section>
  </div>;
}
