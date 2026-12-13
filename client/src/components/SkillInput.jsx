import { useRef, useState } from "react";

// A text box that turns words into skill chips, which can be removed again.
// `kind` is "teach" or "learn" and only changes the colour.
export default function SkillInput({ id, kind, label, placeholder, skills, onChange }) {
  const [text, setText] = useState("");
  const input = useRef(null);

  // Same clean-up as the server: small letters, no extra spaces, no doubles
  const add = (words) => {
    const cleaned = words.toLowerCase().split(",").map((word) => word.trim()).filter(Boolean);
    if (cleaned.length) onChange([...new Set([...skills, ...cleaned])]);
    setText("");
  };

  const remove = (skill) => {
    onChange(skills.filter((s) => s !== skill));
    input.current.focus();
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault(); // Enter adds the skill, it must not save the whole form
      add(text);
    }
    // In an empty box, Backspace removes the last chip (but not while the key is held down)
    if (e.key === "Backspace" && !text && !e.repeat) onChange(skills.slice(0, -1));
  };

  return (
    <>
      <label htmlFor={id}>{label}</label>
      <div className={`chips box ${kind}`}>
        {skills.map((skill) => (
          <span key={skill} className="chip">
            {skill}
            <button type="button" aria-label={`Remove ${skill}`} onClick={() => remove(skill)}>×</button>
          </span>
        ))}
        <input
          id={id} ref={input} value={text} autoComplete="off"
          placeholder={skills.length ? "Add another" : placeholder}
          onChange={(e) => (e.target.value.includes(",") ? add(e.target.value) : setText(e.target.value))}
          onKeyDown={onKeyDown}
          onBlur={() => add(text)}
        />
      </div>
    </>
  );
}
