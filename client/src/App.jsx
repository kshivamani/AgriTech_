import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { api } from "./api";
import Layout from "./components/Layout";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";
import Marketplace from "./pages/Marketplace";
import Land from "./pages/Land";
import Orders from "./pages/Orders";
import LeaseRequests from "./pages/LeaseRequests";
import Admin from "./pages/Admin";
import Profile from "./pages/Profile";

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [cart, setCart] = useState(() => {
    try { return JSON.parse(localStorage.getItem("agritech-cart") || "[]"); }
    catch { return []; }
  });
  const [toast, setToast] = useState("");
  const location = useLocation();

  const notify = useCallback((message) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("agritech-token");
    if (!token) {
      setReady(true);
      return;
    }
    api("/auth/me")
      .then(({ user: currentUser }) => setUser(currentUser))
      .catch(() => localStorage.removeItem("agritech-token"))
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    localStorage.setItem("agritech-cart", JSON.stringify(cart));
  }, [cart]);

  const signIn = useCallback((result) => {
    localStorage.setItem("agritech-token", result.token);
    setUser(result.user);
  }, []);
  
  const signOut = useCallback(() => {
    localStorage.removeItem("agritech-token");
    setUser(null);
    setCart([]);
    notify("You have been signed out.");
  }, [notify]);
  const value = useMemo(() => ({
    user, setUser, cart, setCart, notify, signIn, signOut
  }), [user, cart, notify, signIn, signOut]);

  if (!ready) return <div className="loading-screen"><span className="loader" /> Loading your workspace</div>;

  return (
    <AppContext.Provider value={value}>
      {!user ? (
        <Routes>
          <Route path="/login" element={<AuthPage />} />
          <Route path="/register" element={<AuthPage register />} />
          <Route path="*" element={<Navigate to="/login" replace state={{ from: location.pathname }} />} />
        </Routes>
      ) : (
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/marketplace" element={<Marketplace />} />
            <Route path="/land" element={<Land />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/requests" element={<LeaseRequests />} />
            <Route path="/admin" element={user.role === "admin" ? <Admin /> : <Navigate to="/" replace />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </AppContext.Provider>
  );
}
