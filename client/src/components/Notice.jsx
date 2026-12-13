import { useEffect, useRef, useState } from "react";
import Reviews from "./Reviews";

const average = ({ rating, ratingCount }) =>
  `★ ${rating.toFixed(1)} from ${ratingCount} ${ratingCount === 1 ? "review" : "reviews"}`;

// How well we fit, as a ring that fills up
function ScoreRing({ percent }) {
  return (
    <svg className="ring" viewBox="0 0 56 56" role="img" aria-label={`${percent}% match`}>
      <circle cx="28" cy="28" r="24" />
      {/* pathLength="100" makes the ring 100 units long, so the dash is simply the percent */}
      <circle className="fill" cx="28" cy="28" r="24" pathLength="100" strokeDasharray={`${percent} 100`} />
      <text x="28" y="33">{percent}%</text>
    </svg>
  );
}

// The browser's own pop-up window: it traps the keyboard and closes with Esc by itself
function ReviewDialog({ person, onClose }) {
  const dialog = useRef(null);

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
  }, []);

  return (
    <dialog ref={dialog} onClose={onClose} aria-label={`Reviews for ${person.name}`}>
      <h2>{person.name}</h2>
      <p className="meta">{average(person)}</p>
      <Reviews person={person} />
      <form method="dialog"><button>Close</button></form>
    </dialog>
  );
}

// A student's notice with one tear-off tab for each skill they teach.
// `match` highlights the skills you share, `asked` is the skill you already tore off.
export default function Notice({ person, match, asked, onTear }) {
  const [reading, setReading] = useState(false); // are the reviews open?
  const highlight = (skill, shared) => (shared?.includes(skill) ? <mark>{skill}</mark> : skill);

  return (
    <article className={`notice ${match?.type || ""} ${asked ? "asked" : ""}`}>
      <div className="sheet">
        <div className="head">
          <div>
            <h2>{person.name}</h2>
            <p className="meta">{person.department || "Student"}</p>
            {person.ratingCount > 0 ? (
              <button className="link rating" onClick={() => setReading(true)}>{average(person)}</button>
            ) : (
              <p className="meta">No reviews yet</p>
            )}
          </div>
          {match?.percent > 0 && <ScoreRing percent={match.percent} />}
        </div>
        {match?.type === "perfect" && <p className="badge">Perfect match</p>}
        {person.bio && <p className="bio">{person.bio}</p>}

        {person.skillsWanted.length > 0 && (
          <>
            <p className="meta">Wants to learn</p>
            <ul className="wants">
              {person.skillsWanted.map((skill) => <li key={skill}>{highlight(skill, match?.iTeachThem)}</li>)}
            </ul>
          </>
        )}
        <p className="meta" role="status">
          {asked && `You asked for ${asked}`}
          {!asked && !person.skillsOffered.length && "Nothing to teach yet"}
          {!asked && person.skillsOffered.length > 0 && (onTear ? "Tear off what you want to learn" : "Can teach")}
        </p>
      </div>

      <div className="tabs">
        {person.skillsOffered.map((skill) => (
          <button
            key={skill}
            className={skill === asked ? "torn" : ""}
            disabled={!onTear || Boolean(asked)}
            aria-label={onTear && `Ask ${person.name} to teach you ${skill}`}
            onClick={() => onTear(skill)}
          >
            {highlight(skill, match?.theyTeachMe)}
          </button>
        ))}
      </div>

      {reading && <ReviewDialog person={person} onClose={() => setReading(false)} />}
    </article>
  );
}
