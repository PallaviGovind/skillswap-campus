import { useState } from "react";
import api, { errorText } from "../api";
import Notice from "./Notice";
import Reviews from "./Reviews";
import SkillInput from "./SkillInput";

export default function Profile({ user, onUpdate, notify }) {
  const [form, setForm] = useState({
    name: user.name,
    department: user.department || "",
    bio: user.bio || "",
    skillsOffered: user.skillsOffered,
    skillsWanted: user.skillsWanted,
  });

  const change = (field, value) => setForm((old) => ({ ...old, [field]: value }));
  const changeText = (e) => change(e.target.name, e.target.value);

  const save = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put("/users/me", form);
      onUpdate(res.data);
      notify("Profile saved");
    } catch (err) {
      notify(errorText(err), "error");
    }
  };

  return (
    <>
      <h1>Your notice</h1>
      <p className="lead">The notice changes as you type. This is what other students will see.</p>
      <div className="profile">
        <form onSubmit={save} className="form paper">
          <label htmlFor="name">Name</label>
          <input id="name" name="name" required maxLength={60} value={form.name} onChange={changeText} />
          <label htmlFor="department">Department</label>
          <input id="department" name="department" maxLength={60} value={form.department} onChange={changeText} />
          <label htmlFor="bio">Bio</label>
          <textarea id="bio" name="bio" rows={3} maxLength={300} value={form.bio} onChange={changeText} />
          <SkillInput
            id="skillsOffered" kind="teach" label="Skills I can teach (press Enter after each one)" placeholder="java"
            skills={form.skillsOffered} onChange={(skills) => change("skillsOffered", skills)}
          />
          <SkillInput
            id="skillsWanted" kind="learn" label="Skills I want to learn (press Enter after each one)" placeholder="react"
            skills={form.skillsWanted} onChange={(skills) => change("skillsWanted", skills)}
          />
          <button type="submit">Save profile</button>
        </form>
        <div>
          <div className="notices"><Notice person={{ ...user, ...form }} /></div>
          <section>
            <h2>What others say about you</h2>
            <Reviews person={user} />
          </section>
        </div>
      </div>
    </>
  );
}
