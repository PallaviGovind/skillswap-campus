import { useEffect, useState } from "react";
import api, { errorText } from "../api";
import CircleBoard from "./CircleBoard";
import Empty from "./Empty";
import Skeleton from "./Skeleton";

export default function Circles({ user, notify, go }) {
  const [suggestions, setSuggestions] = useState(null);
  const [circles, setCircles] = useState(null);
  const [error, setError] = useState("");

  const load = () =>
    Promise.all([api.get("/circles/suggestions"), api.get("/circles")])
      .then(([found, mine]) => {
        setSuggestions(found.data);
        setCircles(mine.data.filter((c) => c.members.every((m) => m.user)));
      })
      .catch((err) => setError(errorText(err)));

  useEffect(() => {
    load();
  }, []);

  // Sends the change, says how it went, then loads the circles again
  const act = async (request, done) => {
    try {
      await request;
      notify(done);
    } catch (err) {
      notify(errorText(err), "error");
    }
    load();
  };

  const start = ({ members }) =>
    act(api.post("/circles", { users: [members[1].user._id, members[2].user._id] }), "Circle started");
  const respond = (id, status) =>
    act(api.patch(`/circles/${id}`, { status }), status === "accepted" ? "You joined the circle" : "Circle called off");

  if (error) return <Empty title="Could not load your circles">{error}</Empty>;

  return (
    <>
      <h1>Skill circles</h1>
      <p className="lead">
        When two people can't swap, three can. Each person ties their string by accepting. Once the loop is closed,
        everyone sees each other's email.
      </p>

      <div className="columns">
        <section>
          <h2>Suggested circles</h2>
          {!suggestions && <Skeleton className="board" count={1} />}
          {suggestions?.length === 0 && (
            <Empty title="No new circles right now" action="Edit my skills" onAction={() => go("Profile")}>
              Every skill you add makes a circle more likely.
            </Empty>
          )}
          {suggestions?.map((s) => (
            <CircleBoard key={s.members.map((m) => m.user._id).join()} members={s.members} user={user}>
              <button onClick={() => start(s)}>Start circle</button>
            </CircleBoard>
          ))}
        </section>

        <section>
          <h2>My circles</h2>
          {!circles && <Skeleton className="board" count={1} />}
          {circles?.length === 0 && <Empty title="You are not in a circle yet">Circles you start or join show up here.</Empty>}
          {circles?.map((c) => {
            const accepted = c.members.filter((m) => m.accepted).length;
            const mine = c.members.find((m) => m.user._id === user._id);
            return (
              <CircleBoard key={c._id} members={c.members} user={user}>
                <p className={`status ${c.status}`} role="status">
                  {c.status === "pending" && `${accepted} of ${c.members.length} accepted`}
                  {c.status === "accepted" && "The loop is closed. Say hello:"}
                  {c.status === "rejected" && "This circle was called off"}
                </p>
                {c.status === "accepted" && c.members.filter((m) => m !== mine).map((m) => (
                  <p key={m.user._id}>{m.user.name}: <a href={`mailto:${m.user.email}`}>{m.user.email}</a></p>
                ))}
                {c.status === "pending" && (
                  <div className="actions">
                    {!mine.accepted && <button onClick={() => respond(c._id, "accepted")}>Accept</button>}
                    <button className="secondary" onClick={() => respond(c._id, "rejected")}>
                      {mine.accepted ? "Cancel" : "Reject"}
                    </button>
                  </div>
                )}
              </CircleBoard>
            );
          })}
        </section>
      </div>
    </>
  );
}
