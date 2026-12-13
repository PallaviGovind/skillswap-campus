// A skill circle drawn as three notes pinned on a loop of string.
// Each piece of string is one person teaching the next. It is tied when that person accepts.

// One third of the loop, turned by 120 degrees for each person
const STRING = "M200 43 A112 112 0 0 1 297 211";

// Where each person's things go, clockwise from the top. `arrow` is an angle on the loop.
const PLACES = [
  { note: { left: "50%", top: "16%" }, tag: { left: "75%", top: "34%" }, arrow: 84 },
  { note: { left: "75%", top: "67%" }, tag: { left: "52%", top: "89%" }, arrow: 212 },
  { note: { left: "25%", top: "67%" }, tag: { left: "25%", top: "34%" }, arrow: 314 },
];

export default function CircleBoard({ members, user, children }) {
  const isMe = (m) => m.user._id === user._id;

  // A circle has no beginning, so draw it starting from you
  const me = members.findIndex(isMe);
  const ring = [...members.slice(me), ...members.slice(0, me)];

  return (
    <div className="circle">
      <div className="board" aria-hidden="true">
        <svg viewBox="0 0 400 300">
          {ring.map((m, i) => (
            <g key={m.user._id}>
              <path className="string loose" d={STRING} transform={`rotate(${i * 120} 200 155)`} />
              {m.accepted && (
                <path className="string tied" d={STRING} transform={`rotate(${i * 120} 200 155)`} pathLength="1" style={{ "--turn": i }} />
              )}
              <path className="string" d="M196 37 L203 43 L196 49" transform={`rotate(${PLACES[i].arrow} 200 155)`} />
            </g>
          ))}
        </svg>
        {ring.map((m, i) => (
          <div key={m.user._id} className="note" style={PLACES[i].note}>
            <b>{isMe(m) ? "You" : m.user.name}</b>
            {m.user.department || "Student"}
          </div>
        ))}
        {ring.map((m, i) => (
          <span key={m.user._id} className="tag" style={{ ...PLACES[i].tag, "--turn": i }}>{m.skill}</span>
        ))}
      </div>

      <ul>
        {ring.map((m, i) => {
          const next = ring[(i + 1) % ring.length];
          return (
            <li key={m.user._id}>
              {isMe(m) ? "You teach" : `${m.user.name} teaches`} {isMe(next) ? "you" : next.user.name} <b>{m.skill}</b>
            </li>
          );
        })}
      </ul>
      {children}
    </div>
  );
}
