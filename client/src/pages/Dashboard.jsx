import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BadgeDollarSign,
  BarChart3,
  Boxes,
  CirclePlus,
  Handshake,
  Leaf,
  MapPin,
  PackageCheck,
  ShoppingBasket,
  Sprout,
  Users,
} from "lucide-react";
import { api, money, titleCase } from "../api";
import { useApp } from "../App";

function Metric({ label, value, note, icon: Icon, tone = "green", trend }) {
  return (
    <article className="metric-card">
      <div className={`metric-icon ${tone}`}>
        <Icon size={19} />
      </div>
      <span className="metric-label">{label}</span>
      <strong className="metric-value">{value}</strong>
      <span className={`metric-note ${trend === "down" ? "note-down" : ""}`}>
        {trend === "down" ? (
          <ArrowDownRight size={14} />
        ) : (
          <ArrowUpRight size={14} />
        )}
        {note}
      </span>
    </article>
  );
}

export default function Dashboard() {
  const { user, notify } = useApp();
  const [data, setData] = useState({
    orders: [],
    products: [],
    land: [],
    requests: [],
    summary: null,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const jobs = [
      api("/orders").then((orders) => ["orders", orders]),
      api(
        user.role === "farmer" || user.role === "admin"
          ? "/products/mine"
          : "/products",
      ).then((products) => ["products", products]),
      (user.role === "landowner" || user.role === "admin"
        ? api("/land/mine")
        : api("/land")
      ).then((land) => ["land", land]),
    ];
    if (user.role === "admin")
      jobs.push(api("/admin/summary").then((summary) => ["summary", summary]));
    if (user.role === "farmer" || user.role === "landowner")
      jobs.push(
        api("/land/requests").then((requests) => ["requests", requests]),
      );
    Promise.all(jobs)
      .then((results) => {
        if (active)
          setData((current) => ({
            ...current,
            ...Object.fromEntries(results),
          }));
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.role]);

  const orders = data.orders;
  const revenue = orders.reduce(
    (sum, order) => sum + Number(order.total || 0),
    0,
  );
  const roleMeta = {
    farmer: {
      tag: "FARMER WORKSPACE",
      lead: "Your farm, flourishing.",
      text: "Here's what's happening across your harvest today.",
      metric: [
        "Active products",
        data.products.length,
        "listed in marketplace",
        Boxes,
        "green",
      ],
      second: [
        "Orders to fulfill",
        orders.filter((o) =>
          ["pending", "confirmed", "ready"].includes(o.status),
        ).length,
        "across your harvest",
        ShoppingBasket,
        "orange",
      ],
      third: [
        "Sales to date",
        money(revenue),
        "from your orders",
        BadgeDollarSign,
        "blue",
      ],
    },
    customer: {
      tag: "YOUR COMMUNITY",
      lead: "Good morning, " + (user.name?.split(" ")[0] || "friend") + ".",
      text: "Fresh from the farm, and right here for you.",
      metric: [
        "Orders placed",
        orders.length,
        "all your purchases",
        ShoppingBasket,
        "green",
      ],
      second: [
        "Local products",
        data.products.length,
        "ready to discover",
        Boxes,
        "orange",
      ],
      third: [
        "Your local spend",
        money(revenue),
        "supporting growers",
        BadgeDollarSign,
        "blue",
      ],
    },
    landowner: {
      tag: "LANDOWNER WORKSPACE",
      lead: "Your land can grow more.",
      text: "Connect good soil with the people ready to grow.",
      metric: [
        "Land listings",
        data.land.length,
        "spaces you share",
        MapPin,
        "green",
      ],
      second: [
        "Lease requests",
        data.requests.length,
        "farmers interested",
        Handshake,
        "orange",
      ],
      third: [
        "Marketplace reach",
        data.land.filter((item) => item.available).length,
        "available listings",
        Sprout,
        "blue",
      ],
    },
    admin: {
      tag: "PLATFORM OVERVIEW",
      lead: "Growing good, together.",
      text: "A pulse on everything happening across AgriTech.",
      metric: [
        "Community members",
        data.summary?.users ?? "—",
        "registered accounts",
        Users,
        "green",
      ],
      second: [
        "Market orders",
        data.summary?.orders ?? "—",
        "all-time orders",
        ShoppingBasket,
        "orange",
      ],
      third: [
        "Marketplace sales",
        money(data.summary?.revenue),
        "gross order value",
        BadgeDollarSign,
        "blue",
      ],
    },
  };
  const meta = roleMeta[user.role] || roleMeta.customer;
  const latest = [...orders]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 4);
  const chartDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - 6 + index);
    return {
      date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`,
      label: date.toLocaleDateString(undefined, { weekday: "short" }),
    };
  });
  const activityByDate = new Map(
    (data.summary?.activity || []).map((entry) => [entry._id, entry]),
  );
  const chartData = chartDays.map(({ date, label }) => {
    if (user.role === "admin")
      return { label, amount: activityByDate.get(date)?.sales || 0 };
    const entries = user.role === "landowner" ? data.requests : orders;
    const amount = entries.filter(
      (entry) => entry.createdAt?.slice(0, 10) === date,
    ).length;
    return { label, amount };
  });
  const highestActivity = Math.max(...chartData.map((day) => day.amount), 1);
  const chartValues = chartData.map((day) =>
    day.amount
      ? Math.min(
          98,
          Math.max(12, Math.round((day.amount / highestActivity) * 92)),
        )
      : 8,
  );

  if (loading)
    return (
      <div className="loading-inline">
        <span className="loader" /> Gathering your latest numbers...
      </div>
    );
  return (
    <div className="dashboard-page">
      <div className="welcome-row">
        <div>
          <div className="eyebrow">
            <span /> {meta.tag}
          </div>
          <h1>{meta.lead}</h1>
          <p>{meta.text}</p>
        </div>
        {user.role !== "admin" && (
          <Link
            className="button button-outline"
            to={user.role === "landowner" ? "/land" : "/marketplace"}
          >
            <CirclePlus size={16} />
            {user.role === "landowner"
              ? "Add a listing"
              : user.role === "farmer"
                ? "List a product"
                : "Explore marketplace"}
          </Link>
        )}
      </div>
      {error && <div className="inline-notice error-notice">{error}</div>}
      <section className="metric-grid">
        {[meta.metric, meta.second, meta.third].map(
          ([label, value, note, Icon, tone]) => (
            <Metric
              key={label}
              label={label}
              value={value}
              note={note}
              icon={Icon}
              tone={tone}
            />
          ),
        )}
      </section>
      <section className="dashboard-main-grid">
        <article className="panel activity-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">YOUR MOMENTUM</span>
              <h2>
                {user.role === "customer"
                  ? "Your shopping journey"
                  : user.role === "landowner"
                    ? "Land connections"
                    : "Marketplace activity"}
              </h2>
            </div>
            <button
              className="period-pill"
              onClick={() => notify("Showing activity from the last 7 days.")}
            >
              Last 7 days <span>⌄</span>
            </button>
          </div>
          <div className="chart-summary">
            <strong>
              {user.role === "admin"
                ? money(data.summary?.revenue)
                : user.role === "farmer"
                  ? money(revenue)
                  : user.role === "landowner"
                    ? data.requests.length
                    : orders.length}
            </strong>
            <span>
              {user.role === "landowner"
                ? "lease conversations"
                : user.role === "customer"
                  ? "orders placed"
                  : "total value"}
            </span>
            <span className="chart-trend">
              <ArrowUpRight size={14} /> Activity overview
            </span>
          </div>
          <div className="chart-wrap">
            <div className="chart-y-labels">
              <span>100</span>
              <span>75</span>
              <span>50</span>
              <span>25</span>
              <span>0</span>
            </div>
            <div className="chart-plot">
              <div className="chart-gridlines">
                <i />
                <i />
                <i />
                <i />
                <i />
              </div>
              <div className="chart-bars">
                {chartValues.map((height, index) => (
                  <div className="chart-bar-col" key={chartData[index].label}>
                    <div
                      className={`chart-bar ${index === 6 ? "bar-highlight" : ""}`}
                      style={{ height: `${height}%` }}
                      title={`${chartData[index].label}: ${chartData[index].amount} ${user.role === "admin" ? "in sales" : "activities"}`}
                    />
                    <span>{chartData[index].label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </article>
        <article className="panel quick-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">GET THINGS DONE</span>
              <h2>Quick actions</h2>
            </div>
          </div>
          <div className="quick-list">
            {user.role === "farmer" && (
              <>
                <Link to="/marketplace" className="quick-action">
                  <span className="quick-icon quick-green">
                    <CirclePlus size={18} />
                  </span>
                  <span>
                    <strong>Add a product</strong>
                    <small>Share your harvest with buyers</small>
                  </span>
                  <ArrowRight size={16} />
                </Link>
                <Link to="/orders" className="quick-action">
                  <span className="quick-icon quick-orange">
                    <PackageCheck size={18} />
                  </span>
                  <span>
                    <strong>Manage orders</strong>
                    <small>Keep your deliveries moving</small>
                  </span>
                  <ArrowRight size={16} />
                </Link>
                <Link to="/land" className="quick-action">
                  <span className="quick-icon quick-blue">
                    <MapPin size={18} />
                  </span>
                  <span>
                    <strong>Find a field</strong>
                    <small>Discover land available to lease</small>
                  </span>
                  <ArrowRight size={16} />
                </Link>
              </>
            )}
            {user.role === "customer" && (
              <>
                <Link to="/marketplace" className="quick-action">
                  <span className="quick-icon quick-green">
                    <ShoppingBasket size={18} />
                  </span>
                  <span>
                    <strong>Shop the harvest</strong>
                    <small>Find fresh local produce</small>
                  </span>
                  <ArrowRight size={16} />
                </Link>
                <Link to="/orders" className="quick-action">
                  <span className="quick-icon quick-orange">
                    <PackageCheck size={18} />
                  </span>
                  <span>
                    <strong>Track your orders</strong>
                    <small>See what's on the way</small>
                  </span>
                  <ArrowRight size={16} />
                </Link>
                <Link to="/profile" className="quick-action">
                  <span className="quick-icon quick-blue">
                    <Users size={18} />
                  </span>
                  <span>
                    <strong>Update your details</strong>
                    <small>Keep your profile up to date</small>
                  </span>
                  <ArrowRight size={16} />
                </Link>
              </>
            )}
            {user.role === "landowner" && (
              <>
                <Link to="/land" className="quick-action">
                  <span className="quick-icon quick-green">
                    <CirclePlus size={18} />
                  </span>
                  <span>
                    <strong>List available land</strong>
                    <small>Put unused land to good use</small>
                  </span>
                  <ArrowRight size={16} />
                </Link>
                <Link to="/requests" className="quick-action">
                  <span className="quick-icon quick-orange">
                    <Handshake size={18} />
                  </span>
                  <span>
                    <strong>Review requests</strong>
                    <small>Connect with local farmers</small>
                  </span>
                  <ArrowRight size={16} />
                </Link>
                <Link to="/profile" className="quick-action">
                  <span className="quick-icon quick-blue">
                    <Users size={18} />
                  </span>
                  <span>
                    <strong>Update your details</strong>
                    <small>Make it easy to get in touch</small>
                  </span>
                  <ArrowRight size={16} />
                </Link>
              </>
            )}
            {user.role === "admin" && (
              <>
                <Link to="/admin" className="quick-action">
                  <span className="quick-icon quick-green">
                    <Users size={18} />
                  </span>
                  <span>
                    <strong>Manage community</strong>
                    <small>Review member accounts</small>
                  </span>
                  <ArrowRight size={16} />
                </Link>
                <Link to="/admin" className="quick-action">
                  <span className="quick-icon quick-orange">
                    <BarChart3 size={18} />
                  </span>
                  <span>
                    <strong>Platform activity</strong>
                    <small>Explore orders and listings</small>
                  </span>
                  <ArrowRight size={16} />
                </Link>
                <Link to="/admin" className="quick-action">
                  <span className="quick-icon quick-blue">
                    <Handshake size={18} />
                  </span>
                  <span>
                    <strong>Resolve complaints</strong>
                    <small>Keep the marketplace healthy</small>
                  </span>
                  <ArrowRight size={16} />
                </Link>
              </>
            )}
          </div>
          <div className="quick-footer">
            <Leaf size={15} /> Small steps make a big difference.
          </div>
        </article>
      </section>
      <section className="panel recent-panel">
        <div className="panel-heading">
          <div>
            <span className="panel-kicker">LATEST UPDATES</span>
            <h2>Recent orders</h2>
          </div>
          <Link to="/orders" className="text-link">
            View all <ArrowRight size={15} />
          </Link>
        </div>
        {latest.length === 0 ? (
          <div className="empty-state compact-empty">
            <div className="empty-icon">
              <Sprout size={23} />
            </div>
            <strong>Nothing growing just yet</strong>
            <p>Your recent orders will show up here.</p>
            <Link
              to={user.role === "customer" ? "/marketplace" : "/orders"}
              className="text-link"
            >
              {user.role === "customer"
                ? "Discover the marketplace"
                : "Explore your orders"}{" "}
              <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>ORDER</th>
                  <th>{user.role === "customer" ? "ITEMS" : "CUSTOMER"}</th>
                  <th>DATE</th>
                  <th>TOTAL</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {latest.map((order) => (
                  <tr key={order._id}>
                    <td>
                      <span className="order-id">
                        #{order._id.slice(-6).toUpperCase()}
                      </span>
                    </td>
                    <td>
                      {user.role === "customer"
                        ? order.items.map((item) => item.name).join(", ")
                        : order.customer?.name || "Customer"}
                    </td>
                    <td>
                      {new Date(order.createdAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                    </td>
                    <td className="table-price">{money(order.total)}</td>
                    <td>
                      <span className={`status-badge status-${order.status}`}>
                        {titleCase(order.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
