import { useEffect, useState } from "react";
import api, { errorText } from "../api";
import Stars from "./Stars";

// What other students wrote about one person
export default function Reviews({ person }) {
  const [reviews, setReviews] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get(`/users/${person._id}/reviews`)
      .then((res) => setReviews(res.data))
      .catch((err) => setError(errorText(err)));
  }, [person._id]);

  if (error) return <p>{error}</p>;
  if (!reviews) return <p className="meta" role="status">Loading reviews</p>;
  if (!reviews.length) return <p className="meta">No reviews yet. They come after an accepted swap.</p>;

  return (
    <ul className="reviews">
      {reviews.map((r) => (
        <li key={r._id}>
          <Stars value={r.stars} />
          {r.review && <p className="bio">{r.review}</p>}
          <p className="meta">{r.from?.name || "A former student"}</p>
        </li>
      ))}
    </ul>
  );
}
