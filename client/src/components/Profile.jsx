import { useState } from "react";
import api from "../api";

const toText = (arr) => (arr || []).join(", ");
const toList = (text) => text.split(",").map((s) => s.trim()).filter(Boolean);

export default function Profile({ user, onUpdate }) {
  const [form, setForm] = useState({
    name: user.name,
    department: user.department || "",
    bio: user.bio || "",
    skillsOffered: toText(user.skillsOffered),
    skillsWanted: toText(user.skillsWanted),
  });
  const [msg, setMsg] = useState("");

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setMsg("");
    try {
      const res = await api.put("/users/me", {
        ...form,
        skillsOffered: toList(form.skillsOffered),
        skillsWanted: toList(form.skillsWanted),
      });
      onUpdate(res.data);
      setMsg("Profile saved ✅");
    } catch (err) {
      setMsg(err.response?.data?.message || "Could not save profile");
    }
  };

  return (
    <form onSubmit={save} className="form single">
      <label htmlFor="name">Name</label>
      <input id="name" name="name" required value={form.name} onChange={change} />
      <label htmlFor="department">Department</label>
      <input id="department" name="department" value={form.department} onChange={change} />
      <label htmlFor="bio">Bio</label>
      <textarea id="bio" name="bio" maxLength={300} value={form.bio} onChange={change} />
      <label htmlFor="skillsOffered">Skills I can teach (comma separated)</label>
      <input id="skillsOffered" name="skillsOffered" placeholder="java, python, guitar" value={form.skillsOffered} onChange={change} />
      <label htmlFor="skillsWanted">Skills I want to learn (comma separated)</label>
      <input id="skillsWanted" name="skillsWanted" placeholder="react, figma" value={form.skillsWanted} onChange={change} />
      <button type="submit">Save Profile</button>
      {msg && <p role="status">{msg}</p>}
    </form>
  );
}