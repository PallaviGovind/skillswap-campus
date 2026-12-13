// A finished rating, for example four full stars and one empty star
export default function Stars({ value }) {
  return (
    <span className="stars" role="img" aria-label={`${value} out of 5 stars`}>
      {"★".repeat(value)}{"☆".repeat(5 - value)}
    </span>
  );
}
