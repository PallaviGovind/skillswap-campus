import { useEffect, useState } from "react";
import api from "../api";

export default function Matches({ user }) {
  const [matches, setMatches] = useState(null);
  const [sent, setSent] = useState({});
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.get("/users/matches"), api.get("/swaps")])
      .then(([found, swaps]) => {
        setMatches(found.data);
        const pending = swaps.data.filter((s) => s.to && s.from?._id === user._id && s.status === "pending");
        setSent(Object.fromEntries(pending.map((s) => [s.to._id, true])));
      })
      .catch(() => setError("Could not load matches"));
  }, [user]);

  const sendRequest = async (m) => {
    setError("");
    try {
      await api.post("/swaps", {
        to: m.user._id,
        offerSkill: m.iTeachThem[0] || user.skillsOffered[0],
        wantSkill: m.theyTeachMe[0] || m.user.skillsOffered[0],
        message: "Hi! Would you like to swap skills?",
      });
      setSent({ ...sent, [m.user._id]: true });
    } catch (err) {
      setError(err.response?.data?.message || "Could not send request");
    }
  };

  if (!user.skillsOffered?.length || !user.skillsWanted?.length)
    return <p>👉 Go to <b>Profile</b> and add skills you can teach and want to learn.</p>;

  return (
    <div>
      {error && <p className="error">{error}</p>}
      {!matches && !error && <p>Loading...</p>}
      {matches?.length === 0 && <p>No matches yet. Invite friends to join!</p>}
      {matches?.map((m) => (
        <div key={m.user._id} className={`card ${m.type}`}>
          <div>
            <h3>{m.user.name} <small>({m.user.department || "Student"})</small></h3>
            <span className="badge">{m.type === "perfect" ? "⭐ Perfect match" : "Partial match"} · Score {m.score}</span>
            {m.user.bio && <p>{m.user.bio}</p>}
            {m.theyTeachMe.length > 0 && <p>📘 Can teach you: <b>{m.theyTeachMe.join(", ")}</b></p>}
            {m.iTeachThem.length > 0 && <p>🎓 Wants to learn from you: <b>{m.iTeachThem.join(", ")}</b></p>}
          </div>
          <button disabled={sent[m.user._id] || !m.user.skillsOffered.length} onClick={() => sendRequest(m)}>
            {sent[m.user._id] ? "Request sent" : m.user.skillsOffered.length ? "Request swap" : "Nothing to swap yet"}
          </button>
        </div>
      ))}
    </div>
  );
}