import { useState } from "react";
import api, { errorText } from "../api";
import CircleBoard from "./CircleBoard";
import ThemeButton from "./ThemeButton";

// Public sample account, created by `npm run seed` in server/
const DEMO = { email: "demo@skillswap.example", password: "demo123" };

// The circle shown on the welcome page
const YOU = { _id: 1, department: "MCA" };
const EXAMPLE = [
  { user: YOU, skill: "python", accepted: true },
  { user: { _id: 2, name: "Arjun", department: "Design" }, skill: "figma", accepted: true },
  { user: { _id: 3, name: "Meera", department: "CSE" }, skill: "react", accepted: true },
];

export default function AuthForm({ onLogin }) {
  const [mode, setMode] = useState("welcome"); // welcome, login or register
  const [form, setForm] = useState({ name: "", email: "", password: "", department: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const show = (next) => {
    setError("");
    setMode(next);
  };

  const enter = async (path, body) => {
    setError("");
    setBusy(true);
    try {
      const res = await api.post(`/auth/${path}`, body);
      localStorage.setItem("token", res.data.token);
      onLogin(res.data.user);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    enter(mode, form);
  };

  return (
    <div className="welcome">
      <header>
        <button className="logo" onClick={() => show("welcome")}>
          <img src="/favicon.svg" alt="" width="28" height="28" /> SkillSwap Campus
        </button>
        <div className="me">
          <ThemeButton />
          {mode === "welcome" && <button className="link" onClick={() => show("login")}>Log in</button>}
        </div>
      </header>

      <main>
        {mode === "welcome" ? (
          <div>
            <h1>Teach what you know. <br />Learn what you don’t.</h1>
            <p className="lead">
              Someone in the next classroom can teach you React and needs help with Java. SkillSwap finds them. When two
              people don't fit, it finds a circle of three.
            </p>
            <div className="actions">
              <button disabled={busy} onClick={() => enter("login", DEMO)}>{busy ? "Opening..." : "Try the demo"}</button>
              <button className="secondary" onClick={() => show("register")}>Create an account</button>
            </div>
            <p className="meta">The demo needs no account</p>
            {error && <p className="error" role="alert">{error}</p>}
          </div>
        ) : (
          <form onSubmit={submit} className="form paper">
            <h1>{mode === "login" ? "Log in" : "Create an account"}</h1>
            {mode === "register" && (
              <>
                <label htmlFor="name">Full name</label>
                <input id="name" name="name" autoComplete="name" required value={form.name} onChange={change} />
                <label htmlFor="department">Department (optional)</label>
                <input id="department" name="department" placeholder="MCA" value={form.department} onChange={change} />
              </>
            )}
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" autoComplete="email" required value={form.email} onChange={change} />
            <label htmlFor="password">Password (at least 6 characters)</label>
            <input
              id="password" name="password" type="password" required minLength={6}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={form.password} onChange={change}
            />
            <button type="submit" disabled={busy}>{mode === "login" ? "Log in" : "Create account"}</button>
            {error && <p className="error" role="alert">{error}</p>}
            <button type="button" className="link" onClick={() => show(mode === "login" ? "register" : "login")}>
              {mode === "login" ? "New here? Create an account" : "Already have an account? Log in"}
            </button>
          </form>
        )}
        <CircleBoard members={EXAMPLE} user={YOU} />
      </main>
    </div>
  );
}
