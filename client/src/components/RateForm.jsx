import { useState } from "react";

// Five stars and a short review, shown under an accepted swap until you send it.
// The stars are radio buttons, so they also work with the arrow keys.
export default function RateForm({ name, onSend }) {
  const [stars, setStars] = useState(0);
  const [review, setReview] = useState("");

  const submit = (e) => {
    e.preventDefault();
    onSend({ stars, review });
  };

  return (
    <form className="rate" onSubmit={submit}>
      <fieldset>
        <legend>How was your swap with {name}?</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className={n <= stars ? "on" : ""}>
            <input
              type="radio" name="stars" value={n} required
              aria-label={n === 1 ? "1 star" : `${n} stars`}
              checked={n === stars} onChange={() => setStars(n)}
            />
            ★
          </label>
        ))}
      </fieldset>
      <input
        aria-label="Short review (optional)" placeholder="Short review (optional)" maxLength={200}
        value={review} onChange={(e) => setReview(e.target.value)}
      />
      <button>Send rating</button>
    </form>
  );
}
