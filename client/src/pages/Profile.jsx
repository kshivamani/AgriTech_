import { useEffect, useState } from "react";
import { ArrowRight, Check, CircleUserRound, Leaf, MapPin, MessageSquareText, Phone, Sprout } from "lucide-react";
import { api, titleCase } from "../api";
import { useApp } from "../App";

export default function Profile() {
  const { user, setUser, notify } = useApp();
  const [values, setValues] = useState({ name: user.name || "", phone: user.phone || "", location: user.location || "", farmName: user.farmName || "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [complaints, setComplaints] = useState([]);
  const [complaint, setComplaint] = useState({ subject: "", message: "" });
  const [complaintError, setComplaintError] = useState("");
  const [sending, setSending] = useState(false);
  useEffect(() => {
    api("/complaints/mine").then(setComplaints).catch((requestError) => setComplaintError(requestError.message));
  }, []);
  const update = (event) => { setValues({ ...values, [event.target.name]: event.target.value }); setSaved(false); };
  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { user: updated } = await api("/auth/me", { method: "PATCH", body: JSON.stringify(values) });
      setUser(updated);
      setSaved(true);
      notify("Your profile has been updated.");
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  };
  const submitComplaint = async (event) => {
    event.preventDefault();
    setSending(true);
    setComplaintError("");
    try {
      const created = await api("/complaints", { method: "POST", body: JSON.stringify(complaint) });
      setComplaints([created, ...complaints]);
      setComplaint({ subject: "", message: "" });
      notify("Your message has been sent to the AgriTech team.");
    } catch (requestError) { setComplaintError(requestError.message); }
    finally { setSending(false); }
  };
  return <div className="profile-page">
    <div className="page-heading-row"><div><div className="eyebrow"><span /> YOUR AGTECH PROFILE</div><h1>Your roots, your story.</h1><p>A good community starts by knowing the people in it.</p></div></div>
    <div className="profile-layout"><aside className="profile-summary panel"><div className="profile-cover"><div className="profile-cover-sun" /><div className="profile-cover-hill" /></div><div className="profile-summary-body"><div className="profile-large-avatar">{user.name?.slice(0, 1).toUpperCase()}</div><h2>{user.name}</h2><span className="role-pill"><Sprout size={13} /> {titleCase(user.role)}</span><div className="profile-summary-line"><CircleUserRound size={15} />{user.email}</div>{user.location && <div className="profile-summary-line"><MapPin size={15} />{user.location}</div>}<div className="profile-community-note"><Leaf size={17} /><span>Part of a community growing a more connected food system.</span></div></div></aside>
      <section className="panel profile-form-panel"><div className="panel-heading"><div><span className="panel-kicker">PERSONAL DETAILS</span><h2>Profile information</h2></div></div><form className="stack-form profile-form" onSubmit={save}><label>Full name<input name="name" value={values.name} onChange={update} required maxLength={100} /></label><label>Email address<input value={user.email} disabled /><small>Your sign-in email can't be changed here.</small></label><div className="form-grid-two"><label><span className="label-with-icon"><Phone size={14} /> Phone number</span><input name="phone" type="tel" value={values.phone} onChange={update} placeholder="Add a contact number" maxLength={30} /></label><label><span className="label-with-icon"><MapPin size={14} /> Your location</span><input name="location" value={values.location} onChange={update} placeholder="Town or region" maxLength={120} /></label></div>{user.role === "farmer" && <label>Farm name<input name="farmName" value={values.farmName} onChange={update} placeholder="Your farm or growing operation" maxLength={120} /></label>}{error && <div className="form-error">{error}</div>}<div className="profile-save-row">{saved && <span className="saved-message"><Check size={15} /> Changes saved</span>}<button className="button button-primary" disabled={busy}>{busy ? "Saving..." : "Save changes"} <ArrowRight size={15} /></button></div></form></section>
    </div>
    <section className="panel support-panel"><div className="panel-heading"><div><span className="panel-kicker">WE'RE HERE TO HELP</span><h2>Send us a message</h2></div><span className="support-icon"><MessageSquareText size={18} /></span></div><div className="support-grid"><form className="stack-form support-form" onSubmit={submitComplaint}><label>Subject<input value={complaint.subject} onChange={(event) => setComplaint({ ...complaint, subject: event.target.value })} placeholder="What can we help with?" maxLength={120} required /></label><label>Your message<textarea value={complaint.message} onChange={(event) => setComplaint({ ...complaint, message: event.target.value })} rows="3" placeholder="Tell us a little more..." maxLength={2000} required /></label>{complaintError && <div className="form-error">{complaintError}</div>}<button className="button button-primary button-small" disabled={sending}>{sending ? "Sending..." : "Send message"} <ArrowRight size={14} /></button></form><div className="support-history"><strong>Your messages</strong>{complaints.length === 0 ? <p>No messages yet. If you need a hand, we're right here.</p> : complaints.map((item) => <div className="complaint-history-row" key={item._id}><span><strong>{item.subject}</strong><small>{new Date(item.createdAt).toLocaleDateString()}</small></span><span className={`status-badge status-${item.status}`}>{titleCase(item.status)}</span></div>)}</div></div></section>
  </div>;
}
