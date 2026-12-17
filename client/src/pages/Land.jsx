import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Droplets, MapPin, Mountain, Plus, Ruler, Sprout, Wheat, X } from "lucide-react";
import { api, money } from "../api";
import { useApp } from "../App";
import Modal from "../components/Modal";

const blankLand = { title: "", location: "", acres: "", pricePerMonth: "", soil: "", waterAvailable: false, description: "" };

function LandForm({ initial, onSave, onClose, busy }) {
  const [values, setValues] = useState(initial || blankLand);
  const update = (event) => setValues({ ...values, [event.target.name]: event.target.type === "checkbox" ? event.target.checked : event.target.value });
  return <Modal title={initial?._id ? "Update your listing" : "List land for lease"} description="Help a local farmer find a place to put down roots." onClose={onClose}>
    <form className="stack-form" onSubmit={(event) => { event.preventDefault(); onSave(values); }}>
      <label>Listing title<input name="title" value={values.title} onChange={update} placeholder="e.g. Sunny Acres — ready to grow" required maxLength={120} /></label>
      <label>Location<input name="location" value={values.location} onChange={update} placeholder="Town, region" required maxLength={150} /></label>
      <div className="form-grid-two"><label>Land size (acres)<input type="number" name="acres" value={values.acres} onChange={update} min="0.1" step="0.1" required /></label><label>Monthly lease price<input type="number" name="pricePerMonth" value={values.pricePerMonth} onChange={update} min="0" step="0.01" required /></label></div>
      <label>Soil type <span className="optional">OPTIONAL</span><input name="soil" value={values.soil} onChange={update} placeholder="e.g. Loamy, well-draining" maxLength={80} /></label>
      <label className="check-label"><input type="checkbox" name="waterAvailable" checked={Boolean(values.waterAvailable)} onChange={update} /> Water access is available on the property</label>
      <label>Tell farmers about the land<textarea name="description" value={values.description} onChange={update} rows="3" placeholder="Growing conditions, access, lease details..." maxLength={1000} /></label>
      <div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={busy}>{busy ? "Saving..." : initial?._id ? "Save changes" : "Publish listing"} <ArrowRight size={15} /></button></div>
    </form>
  </Modal>;
}

export default function Land() {
  const { user, notify } = useApp();
  const isOwner = user.role === "landowner" || user.role === "admin";
  const [listings, setListings] = useState([]);
  const [mine, setMine] = useState([]);
  const [showMine, setShowMine] = useState(false);
  const [editing, setEditing] = useState(null);
  const [requesting, setRequesting] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [available, own] = await Promise.all([
        api("/land"),
        isOwner ? api("/land/mine") : Promise.resolve([])
      ]);
      setListings(available);
      setMine(own);
      setError("");
    } catch (requestError) { setError(requestError.message); }
  }, [isOwner]);
  useEffect(() => { load(); }, [load]);

  const save = async (values) => {
    setBusy(true);
    try {
      await api(`/land${values._id ? `/${values._id}` : ""}`, {
        method: values._id ? "PATCH" : "POST",
        body: JSON.stringify({ ...values, acres: Number(values.acres), pricePerMonth: Number(values.pricePerMonth) })
      });
      notify(values._id ? "Land listing updated." : "Your land is now listed.");
      setEditing(null);
      await load();
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  };
  const remove = async (listing) => {
    if (!window.confirm(`Remove "${listing.title}"?`)) return;
    try { await api(`/land/${listing._id}`, { method: "DELETE" }); notify("Land listing removed."); await load(); }
    catch (requestError) { setError(requestError.message); }
  };
  const requestLease = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await api(`/land/${requesting._id}/requests`, { method: "POST", body: JSON.stringify({ message }) });
      notify("Your lease request was sent to the landowner.");
      setRequesting(null);
      setMessage("");
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  };

  const shown = showMine ? mine : listings;
  return <div className="land-page">
    <section className="land-hero">
      <div className="land-hero-copy"><div className="eyebrow"><span /> ROOM TO GROW</div><h1>Good soil.<br /><em>New beginnings.</em></h1><p>Find the right land to grow your next season, or give your fields a new story.</p><div className="land-hero-stats"><span><strong>{listings.length}</strong> spaces to grow</span><i /><span><strong>{new Set(listings.map((item) => item.location)).size}</strong> communities</span></div></div>
      <div className="land-hero-visual"><div className="land-hill hill-one" /><div className="land-hill hill-two" /><div className="land-fence">╱&nbsp;&nbsp;&nbsp;╱&nbsp;&nbsp;&nbsp;╱&nbsp;&nbsp;&nbsp;╱</div><div className="land-house">⌂</div><div className="land-card-float"><span><MapPin size={13} /> TODAY'S OPPORTUNITY</span><strong>Find your next field</strong><small>New beginnings start somewhere.</small></div><div className="land-sun" /></div>
    </section>
    <div className="land-title-row"><div><span className="panel-kicker">LAND FOR LEASE</span><h2>A place to put down roots</h2><p>Shared by landowners in your community.</p></div><div className="market-actions">{isOwner && <><button className={`button ${showMine ? "button-outline" : "button-quiet"}`} onClick={() => setShowMine(!showMine)}>{showMine ? "All listings" : "My listings"}</button><button className="button button-primary" onClick={() => setEditing({})}><Plus size={16} /> List your land</button></>}</div></div>
    {error && <div className="inline-notice error-notice"><span>{error}</span><button onClick={() => setError("")} aria-label="Dismiss error"><X size={15} /></button></div>}
    {shown.length === 0 ? <div className="empty-state"><div className="empty-icon"><Mountain size={24} /></div><strong>{showMine ? "Your land listing starts here" : "No land listings just yet"}</strong><p>{showMine ? "Share your land with farmers looking for room to grow." : "New land opportunities will appear here as they become available."}</p>{showMine && <button className="button button-primary" onClick={() => setEditing({})}><Plus size={16} /> List your land</button>}</div> :
      <div className="land-list">{shown.map((item, index) => <article className="land-card" key={item._id}>
        <div className={`land-card-art land-card-art-${index % 3}`}><div className="land-art-sun" /><div className="land-art-hill" /><div className="land-art-hill second" /><span className="land-card-acres"><Ruler size={14} /> {item.acres} acres</span><span className="land-art-barn">⌂</span></div>
        <div className="land-card-content"><div className="land-card-meta"><span className="land-available"><i /> AVAILABLE NOW</span><span className="land-location"><MapPin size={13} /> {item.location}</span></div><h3>{item.title}</h3><div className="land-features"><span><Wheat size={14} /> {item.soil || "Growing soil"}</span><span><Droplets size={14} /> {item.waterAvailable ? "Water access" : "Water not listed"}</span></div><p>{item.description || "A lovely opportunity to grow something good in your community."}</p>
          <div className="land-card-footer"><div><strong>{money(item.pricePerMonth)}</strong><small> / month</small><span>Listed by {item.owner?.name || "Local landowner"}</span></div>
            {isOwner ? (String(item.owner?._id || item.owner) === user.id || user.role === "admin") ? <div className="land-manage"><button className="button button-outline button-small" onClick={() => setEditing(item)}>Edit</button><button className="icon-btn" aria-label="Remove listing" onClick={() => remove(item)}><X size={16} /></button></div> : <span className="land-owner-label">Community listing</span> : user.role === "farmer" ? <button className="button button-primary button-small" onClick={() => { setRequesting(item); setError(""); }}>Request to lease <ArrowRight size={14} /></button> : <span className="land-owner-label">Browse available fields</span>}
          </div>
        </div>
      </article>)}</div>}
    <div className="land-note"><Sprout size={17} /><span>Good land grows good futures.</span><small>Every lease is a chance to help local agriculture thrive.</small></div>
    {editing && <LandForm initial={editing._id ? editing : null} onSave={save} onClose={() => setEditing(null)} busy={busy} />}
    {requesting && <Modal title="Start a lease conversation" description={`Tell ${requesting.owner?.name || "the landowner"} a little about what you'd like to grow.`} onClose={() => setRequesting(null)}><form className="stack-form" onSubmit={requestLease}><div className="request-land-summary"><MapPin size={17} /><span><strong>{requesting.title}</strong><small>{requesting.acres} acres · {requesting.location} · {money(requesting.pricePerMonth)}/month</small></span></div><label>Your message<textarea value={message} onChange={(event) => setMessage(event.target.value)} rows="4" placeholder="Share a little about your farming plans and when you'd like to get started." maxLength={1000} /></label>{error && <div className="form-error">{error}</div>}<div className="modal-actions"><button type="button" className="button button-quiet" onClick={() => setRequesting(null)}>Not now</button><button className="button button-primary" disabled={busy}>{busy ? "Sending..." : "Send request"} <ArrowRight size={15} /></button></div></form></Modal>}
  </div>;
}
