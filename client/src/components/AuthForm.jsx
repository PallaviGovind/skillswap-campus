import { useState } from "react";
import api from "../api";

// Public sample account, created by `npm run seed` in server/
const DEMO = { email: "demo@skillswap.example", password: "demo1234" };

export default function AuthForm({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "", department: "" });
  const [error, setError] = useState("");

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const switchMode = () => {
    setError("");
    setMode(mode === "login" ? "register" : "login");
  };

  const enter = async (path, body) => {
    setError("");
    try {
      const res = await api.post(`/auth/${path}`, body);
      localStorage.setItem("token", res.data.token);
      onLogin(res.data.user);
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    }
  };

  const submit = (e) => {
    e.preventDefault();
    enter(mode, form);
  };

  return (
    <div className="container auth">
      <h1>🔄 SkillSwap Campus</h1>
      <p>Teach what you know. Learn what you don't.</p>
      <form onSubmit={submit} className="form">
        {mode === "register" && (
          <>
            <input name="name" placeholder="Full name" aria-label="Full name" required value={form.name} onChange={change} />
            <input name="department" placeholder="Department (e.g. MCA)" aria-label="Department" value={form.department} onChange={change} />
          </>
        )}
        <input name="email" type="email" placeholder="Email" aria-label="Email" required value={form.email} onChange={change} />
        <input name="password" type="password" placeholder="Password (min 6)" aria-label="Password" required minLength={6} value={form.password} onChange={change} />
        <button type="submit">{mode === "login" ? "Login" : "Create account"}</button>
        <button type="button" className="secondary" onClick={() => enter("login", DEMO)}>
          Try the demo (no account needed)
        </button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="button" className="link" onClick={switchMode}>
        {mode === "login" ? "New here? Create an account" : "Already have an account? Login"}
      </button>
    </div>
  );
}