import { useEffect, useState } from "react";
import api, { errorText } from "../api";
import Empty from "./Empty";
import RateForm from "./RateForm";
import Skeleton from "./Skeleton";
import Stars from "./Stars";

export default function Requests({ user, notify, go }) {
  const [requests, setRequests] = useState(null);
  const [error, setError] = useState("");

  const load = () =>
    api.get("/swaps")
      .then((res) => setRequests(res.data.filter((r) => r.from && r.to))) // without deleted accounts
      .catch((err) => setError(errorText(err)));

  useEffect(() => {
    load();
  }, []);

  // Sends the change, says how it went, then loads the list again
  const act = async (request, done) => {
    try {
      await request;
      notify(done);
      load();
    } catch (err) {
      notify(errorText(err), "error");
    }
  };

  const respond = (id, status) => act(api.patch(`/swaps/${id}`, { status }), `Request ${status}`);
  const rate = (id, rating) => act(api.post(`/swaps/${id}/rating`, rating), "Rating saved");

  return (
    <>
      <h1>Swap requests</h1>
      <p className="lead">You see each other's email once a request is accepted. After the swap, rate each other.</p>

      {error && <Empty title="Could not load your requests">{error}</Empty>}
      {!requests && !error && <Skeleton className="request paper" count={3} />}
      {requests?.length === 0 && (
        <Empty title="No swap requests yet" action="See my matches" onAction={() => go("Matches")}>
          Tear a tab off somebody's notice to send your first one.
        </Empty>
      )}

      {requests?.map((r) => {
        const incoming = r.to._id === user._id;
        const other = incoming ? r.from : r.to;
        return (
          <article key={r._id} className="request paper">
            <div>
              <h2>{incoming ? "From" : "To"} {other.name}</h2>
              <p className={`status ${r.status}`}>
                {r.status === "pending" && `Waiting for ${incoming ? "you" : other.name}`}
                {r.status === "accepted" && "Accepted"}
                {r.status === "rejected" && "Rejected"}
              </p>
            </div>
            <div className="slips">
              <p>You learn <span>{incoming ? r.offerSkill : r.wantSkill}</span></p>
              <p>You teach <span>{incoming ? r.wantSkill : r.offerSkill}</span></p>
            </div>
            <div>
              {r.message && <p className="bio">{r.message}</p>}
              {r.status === "accepted" && <p>Write to <a href={`mailto:${other.email}`}>{other.email}</a></p>}
            </div>
            {incoming && r.status === "pending" && (
              <div className="actions">
                <button onClick={() => respond(r._id, "accepted")}>Accept</button>
                <button className="secondary" onClick={() => respond(r._id, "rejected")}>Reject</button>
              </div>
            )}
            {r.status === "accepted" && !r.myStars && (
              <RateForm name={other.name} onSend={(rating) => rate(r._id, rating)} />
            )}
            {r.myStars && <p className="rate">You gave {other.name} <Stars value={r.myStars} /></p>}
          </article>
        );
      })}
    </>
  );
}
