import { useEffect, useState } from "react";
import api from "../api";

export default function Requests({ user }) {
  const [requests, setRequests] = useState(null);
  const [error, setError] = useState("");

  const load = () =>
    api.get("/swaps")
      .then((res) => setRequests(res.data))
      .catch(() => setError("Could not load requests"));

  useEffect(() => {
    load();
  }, []);

  const respond = async (id, status) => {
    setError("");
    try {
      await api.patch(`/swaps/${id}`, { status });
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not update request");
    }
  };

  return (
    <div>
      {error && <p className="error">{error}</p>}
      {!requests && !error && <p>Loading...</p>}
      {requests?.length === 0 && <p>No swap requests yet.</p>}
      {requests?.map((r) => {
        if (!r.from || !r.to) return null;
        const incoming = r.to._id === user._id;
        const other = incoming ? r.from : r.to;
        return (
          <div key={r._id} className={`card ${r.status}`}>
            <div>
              <h3>{incoming ? "📥 From" : "📤 To"} {other.name}</h3>
              <p>
                {incoming
                  ? <>They teach you <b>{r.offerSkill}</b>, you teach them <b>{r.wantSkill}</b></>
                  : <>You teach <b>{r.offerSkill}</b>, they teach you <b>{r.wantSkill}</b></>}
              </p>
              {r.message && <p><i>"{r.message}"</i></p>}
              <span className="badge">{r.status.toUpperCase()}</span>
              {r.status === "accepted" && <p>📧 Contact: <b>{other.email}</b></p>}
            </div>
            {incoming && r.status === "pending" && (
              <div>
                <button onClick={() => respond(r._id, "accepted")}>Accept</button>
                <button className="danger" onClick={() => respond(r._id, "rejected")}>Reject</button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}