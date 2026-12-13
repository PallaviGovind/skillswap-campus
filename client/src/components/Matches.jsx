import { useEffect, useState } from "react";
import api, { errorText } from "../api";
import Empty from "./Empty";
import NoticeBoard from "./NoticeBoard";

export const NoMatches = ({ go }) => (
  <Empty title="Nobody shares your skills yet" action="Browse all students" onAction={() => go("Browse")}>
    Add more skills to your profile, or look through everyone on campus.
  </Empty>
);

export default function Matches({ user, notify, go }) {
  const [matches, setMatches] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/users/matches")
      .then((res) => setMatches(res.data))
      .catch((err) => setError(errorText(err)));
  }, []);

  let content;
  if (!user.skillsOffered.length || !user.skillsWanted.length)
    content = (
      <Empty title="Your notice is still blank" action="Add my skills" onAction={() => go("Profile")}>
        Add one skill you can teach and one you want to learn. Your matches appear here.
      </Empty>
    );
  else if (error) content = <Empty title="Could not load your matches">{error}</Empty>;
  else
    content = (
      <NoticeBoard user={user} matches={matches} notify={notify}>
        <NoMatches go={go} />
      </NoticeBoard>
    );

  return (
    <>
      <h1>Students who fit your skills</h1>
      <p className="lead">
        The highlighted skills fit yours. On a yellow notice the swap works both ways. A fuller ring means a better fit.
      </p>
      {content}
    </>
  );
}
