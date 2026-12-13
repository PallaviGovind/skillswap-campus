import { useEffect, useState } from "react";
import api from "../api";

function Chain({ members, user }) {
  const label = (m) => (m.user._id === user._id ? "You" : m.user.name);
  return members.map((m, i) => {
    const next = members[(i + 1) % members.length];
    return (
      <p key={m.user._id}>
        <b>{label(m)}</b> → {m.skill} → <b>{label(next)}</b>
      </p>
    );
  });
}

export default function Circles({ user }) {
  const [suggestions, setSuggestions] = useState(null);
  const [circles, setCircles] = useState(null);
  const [error, setError] = useState("");

  const load = () =>
    Promise.all([api.get("/circles/suggestions"), api.get("/circles")])
      .then(([found, mine]) => {
        setSuggestions(found.data);
        setCircles(mine.data.filter((c) => c.members.every((m) => m.user)));
      })
      .catch(() => setError("Could not load circles"));

  useEffect(() => {
    load();
  }, []);

  const act = async (request) => {
    setError("");
    try {
      await request();
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    }
    load();
  };

  const start = ({ members }) =>
    act(() => api.post("/circles", { users: [members[1].user._id, members[2].user._id] }));
  const respond = (id, status) => act(() => api.patch(`/circles/${id}`, { status }));

  return (
    <div>
      <p>No direct swap? Three people can teach each other in a circle. Emails are shared once everyone accepts.</p>
      {error && <p className="error" role="alert">{error}</p>}

      {!circles && !error && <p>Loading...</p>}

      <h2>Suggested circles</h2>
      {suggestions?.length === 0 && <p>No new circles right now. Adding more skills to your profile helps.</p>}
      {suggestions?.map((s) => (
        <div key={s.members.map((m) => m.user._id).join()} className="card">
          <div><Chain members={s.members} user={user} /></div>
          <button onClick={() => start(s)}>Start circle</button>
        </div>
      ))}

      <h2>My circles</h2>
      {circles?.length === 0 && <p>You are not in any circles yet.</p>}
      {circles?.map((c) => {
        const accepted = c.members.filter((m) => m.accepted).length;
        const mine = c.members.find((m) => m.user._id === user._id);
        return (
          <div key={c._id} className={`card ${c.status}`}>
            <div>
              <Chain members={c.members} user={user} />
              <span className="badge">
                {c.status === "pending" ? `${accepted} of ${c.members.length} accepted` : c.status.toUpperCase()}
              </span>
              {c.status === "accepted" && c.members.filter((m) => m !== mine).map((m) => (
                <p key={m.user._id}>📧 {m.user.name}: <b>{m.user.email}</b></p>
              ))}
            </div>
            {c.status === "pending" && (
              <div>
                {!mine.accepted && <button onClick={() => respond(c._id, "accepted")}>Accept</button>}
                <button className="danger" onClick={() => respond(c._id, "rejected")}>
                  {mine.accepted ? "Cancel" : "Reject"}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
