import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Check, ClipboardList, MapPin, PackageCheck, Sprout, X } from "lucide-react";
import { api, money, titleCase } from "../api";
import { useApp } from "../App";

const nextStatus = { pending: "confirmed", confirmed: "ready", ready: "delivered" };
const statusCopy = { pending: "Confirm order", confirmed: "Mark ready", ready: "Mark delivered" };

export default function Orders() {
  const { user, notify } = useApp();
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const load = useCallback(async () => {
    try { setOrders(await api("/orders")); setError(""); }
    catch (requestError) { setError(requestError.message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const updateStatus = async (order, status) => {
    setBusy(order._id);
    try {
      await api(`/orders/${order._id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      notify(`Order marked ${status}.`);
      await load();
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(""); }
  };
  const visible = filter === "all" ? orders : orders.filter((order) => order.status === filter);
  const tabs = ["all", "pending", "confirmed", "ready", "delivered"];

  return <div className="orders-page">
    <div className="page-heading-row"><div><div className="eyebrow"><span /> ORDER MANAGEMENT</div><h1>{user.role === "customer" ? "Your orders, all in one place." : "Every order, moving forward."}</h1><p>{user.role === "customer" ? "Follow your farm-fresh goods from field to front door." : "Keep good food moving from the farm to the people."}</p></div></div>
    <section className="orders-overview">
      <div className="orders-overview-item"><span className="overview-icon green"><ClipboardList size={18} /></span><span><small>Total orders</small><strong>{orders.length}</strong></span></div>
      <div className="orders-overview-item"><span className="overview-icon orange"><PackageCheck size={18} /></span><span><small>On the move</small><strong>{orders.filter((order) => ["pending", "confirmed", "ready"].includes(order.status)).length}</strong></span></div>
      <div className="orders-overview-item"><span className="overview-icon blue"><Sprout size={18} /></span><span><small>Total value</small><strong>{money(orders.reduce((sum, order) => sum + Number(order.total), 0))}</strong></span></div>
    </section>
    <section className="panel orders-panel">
      <div className="panel-heading"><div><span className="panel-kicker">YOUR MARKETPLACE</span><h2>{user.role === "customer" ? "Order history" : "Order queue"}</h2></div><div className="order-count">{visible.length} {visible.length === 1 ? "order" : "orders"}</div></div>
      <div className="filter-tabs">{tabs.map((tab) => <button key={tab} onClick={() => setFilter(tab)} className={filter === tab ? "filter-tab active-filter" : "filter-tab"}>{titleCase(tab === "all" ? "All orders" : tab)}{tab === "all" && <span>{orders.length}</span>}</button>)}</div>
      {error && <div className="inline-notice error-notice">{error}<button onClick={() => setError("")} aria-label="Dismiss error"><X size={15} /></button></div>}
      {visible.length === 0 ? <div className="empty-state compact-empty"><div className="empty-icon"><ClipboardList size={24} /></div><strong>{filter === "all" ? "Your first order is out there" : `No ${filter} orders`}</strong><p>{filter === "all" ? "When someone places an order, you'll find all the details here." : "Try another status filter to see more orders."}</p></div> :
        <div className="order-list">{visible.map((order) => <article className="order-card" key={order._id}>
          <div className="order-card-header"><div><span className="order-id">ORDER #{order._id.slice(-7).toUpperCase()}</span><small>Placed {new Date(order.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}</small></div><span className={`status-badge status-${order.status}`}>{titleCase(order.status)}</span></div>
          <div className="order-card-main"><div className="order-items">{order.items.map((item, index) => <div className="order-item" key={`${item.product}-${index}`}><span className="order-item-leaf"><Sprout size={15} /></span><span><strong>{item.name}</strong><small>{item.quantity} × {money(item.unitPrice)}{user.role === "farmer" && <i> · {item.farmer === user.id ? "Your listing" : "Partner farm"}</i>}</small></span><b>{money(item.quantity * item.unitPrice)}</b></div>)}</div>
            <div className="order-side-info">{user.role !== "customer" && <div><small>CUSTOMER</small><strong>{order.customer?.name || "Customer"}</strong><span>{order.customer?.email}</span></div>}<div><small>DELIVERY TO</small><span className="delivery-address"><MapPin size={13} />{order.deliveryAddress}</span></div><div className="order-total"><span>Order total</span><strong>{money(order.total)}</strong></div>
              {(user.role === "admin" || user.role === "farmer") && nextStatus[order.status] && <button className="button button-primary button-small" disabled={busy === order._id} onClick={() => updateStatus(order, nextStatus[order.status])}>{busy === order._id ? "Updating..." : statusCopy[order.status]} <ArrowRight size={14} /></button>}
              {order.status === "delivered" && <span className="order-complete"><Check size={14} /> Successfully delivered</span>}
              {order.status === "cancelled" && <span className="order-cancelled"><X size={14} /> Order cancelled</span>}
            </div>
          </div>
        </article>)}</div>}
    </section>
  </div>;
}
