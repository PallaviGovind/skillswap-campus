import { useEffect, useState } from "react";
import api, { errorText } from "../api";
import Empty from "./Empty";
import { NoMatches } from "./Matches";
import NoticeBoard from "./NoticeBoard";
import Skeleton from "./Skeleton";

const Skills = ({ title, list, kind }) => (
  <>
    <p className="meta">{title}</p>
    <ul className={`chips ${kind}`}>
      {list.length ? list.map((skill) => <li key={skill} className="chip">{skill}</li>) : <li>Nothing yet</li>}
    </ul>
  </>
);

export default function Dashboard({ user, notify, go }) {
  const [data, setData] = useState(null); // { matches, swaps, circles }
  const [error, setError] = useState("");

  const load = () =>
    Promise.all([api.get("/users/matches"), api.get("/swaps"), api.get("/circles")])
      .then(([matches, swaps, circles]) =>
        setData({ matches: matches.data, swaps: swaps.data, circles: circles.data })
      )
      .catch((err) => setError(errorText(err)));

  useEffect(() => {
    load();
  }, []);

  if (error) return <Empty title="Could not load your dashboard">{error}</Empty>;
  if (!data)
    return (
      <>
        <h1>Dashboard</h1>
        <div className="stats"><Skeleton className="stat" count={5} /></div>
      </>
    );

  const isMe = (person) => person._id === user._id;
  // Without deleted accounts
  const swaps = data.swaps.filter((s) => s.from && s.to);
  const circles = data.circles.filter((c) => c.members.every((m) => m.user));
  const sent = swaps.filter((s) => isMe(s.from));
  const received = swaps.filter((s) => isMe(s.to));
  const accepted = swaps.filter((s) => s.status === "accepted");
  const pending = (list) => list.filter((item) => item.status === "pending");
  const perfect = data.matches.filter((m) => m.type === "perfect");

  const stats = [
    {
      label: "My skills",
      value: user.skillsOffered.length + user.skillsWanted.length,
      detail: `${user.skillsOffered.length} to teach, ${user.skillsWanted.length} to learn`,
      tab: "Profile",
    },
    { label: "Matches found", value: data.matches.length, detail: `${perfect.length} perfect`, tab: "Matches" },
    { label: "Requests sent", value: sent.length, detail: `${pending(sent).length} not answered yet`, tab: "Requests" },
    { label: "Requests received", value: received.length, detail: `${pending(received).length} waiting for you`, tab: "Requests" },
    {
      label: "Swaps accepted",
      value: accepted.length,
      detail: user.ratingCount ? `You are rated ★ ${user.rating.toFixed(1)}` : "Not rated yet",
      tab: "Requests",
    },
  ];

  // Everything that needs an answer from me, with the tab where I can give it
  const todo = [
    ...pending(received).map((s) => ({
      id: s._id,
      text: `${s.from.name} can teach you ${s.offerSkill} and wants to learn ${s.wantSkill}`,
      action: "Answer",
      tab: "Requests",
    })),
    ...pending(circles)
      .filter((c) => c.members.some((m) => isMe(m.user) && !m.accepted))
      .map((c) => ({
        id: c._id,
        text: `${c.members.filter((m) => !isMe(m.user)).map((m) => m.user.name).join(" and ")} want you in their circle`,
        action: "See the circle",
        tab: "Circles",
      })),
    ...accepted.filter((s) => !s.myStars).map((s) => ({
      id: s._id,
      text: `How was your swap with ${isMe(s.from) ? s.to.name : s.from.name}?`,
      action: "Rate it",
      tab: "Requests",
    })),
  ];
  if (!user.skillsOffered.length || !user.skillsWanted.length)
    todo.unshift({
      id: "skills",
      text: "Add one skill you can teach and one you want to learn, then your matches appear",
      action: "Add my skills",
      tab: "Profile",
    });

  return (
    <>
      <h1>Dashboard</h1>
      <div className="stats">
        {stats.map((s) => (
          <button key={s.label} className="stat" onClick={() => go(s.tab)}>
            {s.label} <b>{s.value}</b> {s.detail}
          </button>
        ))}
      </div>

      <div className="columns wide">
        <section>
          <h2>Waiting for you</h2>
          {todo.length === 0 ? (
            <Empty title="All done">New requests and circles show up here.</Empty>
          ) : (
            <ul className="todo paper">
              {todo.map((t) => (
                <li key={t.id}>
                  <span>{t.text}</span>
                  <button className="secondary" onClick={() => go(t.tab)}>{t.action}</button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2>My skills</h2>
          <div className="mine paper">
            <Skills title="I can teach" list={user.skillsOffered} kind="teach" />
            <Skills title="I want to learn" list={user.skillsWanted} kind="learn" />
            <button className="secondary" onClick={() => go("Profile")}>Edit my skills</button>
          </div>
        </section>
      </div>

      <section>
        <h2>Your best matches</h2>
        <NoticeBoard user={user} matches={data.matches.slice(0, 3)} notify={notify} onSent={load}>
          <NoMatches go={go} />
        </NoticeBoard>
        {data.matches.length > 3 && (
          <button className="secondary more" onClick={() => go("Matches")}>See all {data.matches.length} matches</button>
        )}
      </section>
    </>
  );
}
