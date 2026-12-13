import { useCallback, useEffect, useState } from "react";
import api from "./api";
import AuthForm from "./components/AuthForm";
import Browse from "./components/Browse";
import Circles from "./components/Circles";
import Dashboard from "./components/Dashboard";
import Matches from "./components/Matches";
import Profile from "./components/Profile";
import Requests from "./components/Requests";
import ThemeButton from "./components/ThemeButton";
import Toast from "./components/Toast";
import "./App.css";

// The tabs in the menu. Each name is also the component that draws the screen.
const SCREENS = { Dashboard, Matches, Browse, Circles, Requests, Profile };

export default function App() {
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState("Dashboard");
  const [toast, setToast] = useState(null); // the message at the bottom of the page
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem("token")));

  // useCallback keeps these the same between renders, so the screens can use them inside useEffect
  const notify = useCallback((text, type = "success") => setToast({ text, type, id: Date.now() }), []);
  const closeToast = useCallback(() => setToast(null), []);

  // Still logged in from last time? Then load my account.
  useEffect(() => {
    if (!localStorage.getItem("token")) return;
    api.get("/users/me")
      .then((res) => setUser(res.data))
      .catch(() => {}) // no server: show the welcome page, but keep the login for the next visit
      .finally(() => setLoading(false));
  }, []);

  const go = (name) => {
    setTab(name);
    closeToast();
    window.scrollTo(0, 0);
  };

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
    go("Dashboard");
  };

  if (loading) return <p className="page" role="status">Loading</p>;
  if (!user) return <AuthForm onLogin={setUser} />;

  const Screen = SCREENS[tab];
  return (
    <>
      <header>
        <div className="logo"><img src="/favicon.svg" alt="" width="28" height="28" /> SkillSwap Campus</div>
        <nav>
          {Object.keys(SCREENS).map((name) => (
            <button key={name} aria-current={tab === name ? "page" : undefined} onClick={() => go(name)}>{name}</button>
          ))}
        </nav>
        <div className="me">
          <ThemeButton />
          <span>{user.name}</span>
          <button className="link" onClick={logout}>Log out</button>
        </div>
      </header>

      <main key={tab} className="page">
        <Screen user={user} onUpdate={setUser} notify={notify} go={go} />
      </main>
      <Toast toast={toast} onClose={closeToast} />
    </>
  );
}
