import { useEffect, useState } from "react";
import api from "./api";
import AuthForm from "./components/AuthForm";
import Profile from "./components/Profile";
import Matches from "./components/Matches";
import Requests from "./components/Requests";
import Circles from "./components/Circles";
import "./App.css";

export default function App() {
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState("matches");
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem("token")));

  useEffect(() => {
    if (!localStorage.getItem("token")) return;
    api.get("/users/me")
      .then((res) => setUser(res.data))
      .catch((err) => {
        // Keep the session if the server is only temporarily unreachable
        if ([401, 404].includes(err.response?.status)) localStorage.removeItem("token");
      })
      .finally(() => setLoading(false));
  }, []);

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
  };

  if (loading) return <p className="container">Loading...</p>;
  if (!user) return <AuthForm onLogin={setUser} />;

  return (
    <div className="container">
      <header>
        <h1>🔄 SkillSwap Campus</h1>
        <div>Hi, {user.name} <button onClick={logout}>Logout</button></div>
      </header>

      <nav>
        {["matches", "circles", "requests", "profile"].map((t) => (
          <button key={t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </nav>

      {tab === "matches" && <Matches user={user} />}
      {tab === "circles" && <Circles user={user} />}
      {tab === "requests" && <Requests user={user} />}
      {tab === "profile" && <Profile user={user} onUpdate={setUser} />}
    </div>
  );
}