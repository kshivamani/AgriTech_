import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, Leaf, LockKeyhole, Sprout } from "lucide-react";
import { api } from "../api";
import { useApp } from "../App";

const roles = [
  { value: "farmer", label: "Farmer", helper: "I grow and sell" },
  { value: "customer", label: "Customer", helper: "I buy local" },
  { value: "landowner", label: "Landowner", helper: "I lease land" }
];

export default function AuthPage({ register = false }) {
  const [values, setValues] = useState({ name: "", email: "", password: "", role: "farmer", location: "", farmName: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { signIn } = useApp();
  const navigate = useNavigate();

  const update = (event) => setValues({ ...values, [event.target.name]: event.target.value });
  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { token, user } = await api(`/auth/${register ? "register" : "login"}`, {
        method: "POST",
        body: JSON.stringify(register ? values : { email: values.email, password: values.password })
      });
      signIn({ token, user });
      navigate("/");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-visual">
        <Link to="/login" className="auth-brand"><span className="brand-mark"><Sprout size={22} /></span><span>agri<span className="brand-light">tech</span></span></Link>
        <div className="auth-visual-copy">
          <div className="eyebrow"><span /> THE FUTURE IS GROWING</div>
          <h1>Rooted in good.<br /><em>Growing together.</em></h1>
          <p>A better way to grow, source, and connect. Bringing the people behind our food closer together.</p>
        </div>
        <div className="auth-quote"><div className="quote-stars">★★★★★</div><p>“Finally, my harvest has a home before it even leaves the field.”</p><div className="quote-person"><div className="quote-avatar">JM</div><span><strong>Juan M.</strong><small>Smallholder farmer · 3 years</small></span></div></div>
        <div className="auth-leaf leaf-one"><Leaf size={95} /></div><div className="auth-leaf leaf-two"><Leaf size={58} /></div>
      </section>
      <section className="auth-form-side">
        <div className="auth-form-wrap">
          <div className="mobile-auth-brand"><span className="brand-mark"><Sprout size={22} /></span> agri<span className="brand-light">tech</span></div>
          <div className="auth-heading">
            <div className="auth-icon"><LockKeyhole size={20} /></div>
            <h2>{register ? "Create your account" : "Welcome back"}</h2>
            <p>{register ? "Join a community growing a better food system." : "Your growing community is right where you left it."}</p>
          </div>
          <form onSubmit={submit} className="auth-form">
            {register && <>
              <label>Full name<input name="name" value={values.name} onChange={update} placeholder="e.g. Maya Chen" autoComplete="name" required maxLength={100} /></label>
              <div className="auth-role-field"><span>I am a</span>
                <div className="role-picker">
                  {roles.map((role) => <button key={role.value} type="button" className={values.role === role.value ? "role-option selected" : "role-option"} onClick={() => setValues({ ...values, role: role.value })}><strong>{role.label}</strong><small>{role.helper}</small></button>)}
                </div>
              </div>
              <div className="auth-row">
                <label>Location<input name="location" value={values.location} onChange={update} placeholder="Your town or region" maxLength={120} /></label>
                {values.role === "farmer" && <label>Farm name<input name="farmName" value={values.farmName} onChange={update} placeholder="Optional" maxLength={120} /></label>}
              </div>
            </>}
            <label>Email address<input name="email" type="email" value={values.email} onChange={update} placeholder="you@example.com" autoComplete="email" required /></label>
            <label>Password
              <span className="password-wrap">
                <input name="password" type={showPassword ? "text" : "password"} value={values.password} onChange={update} placeholder={register ? "At least 8 characters" : "Enter your password"} autoComplete={register ? "new-password" : "current-password"} minLength={register ? 8 : undefined} required />
                <button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
              </span>
            </label>
            {error && <div className="form-error" role="alert">{error}</div>}
            <button type="submit" className="button button-primary auth-submit" disabled={loading}>{loading ? "One moment..." : register ? "Create account" : "Sign in"} <ArrowRight size={17} /></button>
          </form>
          <p className="auth-switch">{register ? "Already growing with us?" : "New to AgriTech?"} <Link to={register ? "/login" : "/register"}>{register ? "Sign in" : "Create an account"}</Link></p>
          <div className="auth-secure"><span><LockKeyhole size={13} /></span> Your information is securely protected</div>
        </div>
        <span className="auth-copyright">© {new Date().getFullYear()} AgriTech Marketplace</span>
      </section>
    </main>
  );
}
