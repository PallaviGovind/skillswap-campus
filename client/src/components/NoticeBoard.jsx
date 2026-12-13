import { useEffect, useState } from "react";
import api, { errorText } from "../api";
import Notice from "./Notice";
import Skeleton from "./Skeleton";

// A board full of notices. Tearing off a tab sends that student a swap request.
// `matches` is null while the screen is still loading them, `children` is shown when there is nobody,
// `onSent` is optional and runs after a request was sent.
export default function NoticeBoard({ user, matches, notify, onSent, children }) {
  const [asked, setAsked] = useState(null); // the skill I asked each person for, by their id

  useEffect(() => {
    api.get("/swaps")
      .then((res) => {
        const pending = res.data.filter((s) => s.to && s.from?._id === user._id && s.status === "pending");
        setAsked(Object.fromEntries(pending.map((s) => [s.to._id, s.wantSkill])));
      })
      .catch((err) => {
        setAsked({});
        notify(errorText(err), "error");
      });
  }, [user._id, notify]);

  // Tear the tab at once so it feels instant, and put it back if the server says no
  const ask = async (m, skill) => {
    if (!user.skillsOffered.length) return notify("First add a skill you can teach to your profile", "error");

    const mark = (value) => setAsked((old) => ({ ...old, [m.user._id]: value }));
    mark(skill);
    try {
      await api.post("/swaps", {
        to: m.user._id,
        offerSkill: m.iTeachThem[0] || user.skillsOffered[0],
        wantSkill: skill,
        message: "Hi! Would you like to swap skills?",
      });
      notify(`Request sent to ${m.user.name}`);
      onSent?.();
    } catch (err) {
      mark(undefined);
      notify(errorText(err), "error");
    }
  };

  if (!matches || !asked) return <div className="notices"><Skeleton className="notice" count={3} /></div>;
  if (!matches.length) return children;

  return (
    <div className="notices">
      {matches.map((m) => (
        <Notice
          key={m.user._id}
          person={m.user}
          match={m}
          asked={asked[m.user._id]}
          onTear={(skill) => ask(m, skill)}
        />
      ))}
    </div>
  );
}
