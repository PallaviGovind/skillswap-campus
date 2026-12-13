import { useEffect, useState } from "react";
import api, { errorText } from "../api";
import Empty from "./Empty";
import NoticeBoard from "./NoticeBoard";

const FILTERS = { all: "Everyone", teaches: "Can teach it", wants: "Wants to learn it" };

export default function Browse({ user, notify }) {
  const [skill, setSkill] = useState("");
  const [show, setShow] = useState("all");
  const [found, setFound] = useState(null); // the last answer: { skill, students }
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    // Wait until the typing pauses, then ask the server once
    const timer = setTimeout(() => {
      api.get("/users", { params: { skill, show }, signal: controller.signal })
        .then((res) => {
          setFound({ skill, students: res.data });
          setError("");
        })
        .catch((err) => {
          if (!controller.signal.aborted) setError(errorText(err));
        });
    }, 300);

    // Runs before the next search: an old answer must never replace a newer one
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [skill, show]);

  const count = found?.students.length;

  return (
    <>
      <h1>Browse students</h1>
      <p className="lead">Look for any skill, also one that is not on your profile.</p>

      <div className="search">
        <input
          type="search" aria-label="Search by skill" placeholder="Search by skill, for example excel" maxLength={40}
          value={skill} onChange={(e) => setSkill(e.target.value)}
        />
        <div className="filter" role="group" aria-label="Filter">
          {Object.entries(FILTERS).map(([value, label]) => (
            <button key={value} aria-pressed={show === value} onClick={() => setShow(value)}>{label}</button>
          ))}
        </div>
      </div>

      {error && <Empty title="Could not load the students">{error}</Empty>}
      {!error && (
        <>
          <p className="count" role="status">{found && `${count} ${count === 1 ? "student" : "students"}`}</p>
          <NoticeBoard user={user} matches={found && found.students} notify={notify}>
            {found?.skill ? (
              <Empty title="No student found">Try a shorter word, or another filter.</Empty>
            ) : (
              <Empty title="Nobody else is here yet">
                Sample students only show up in the demo. Log out and click "Try the demo" to see a full board.
              </Empty>
            )}
          </NoticeBoard>
        </>
      )}
    </>
  );
}
