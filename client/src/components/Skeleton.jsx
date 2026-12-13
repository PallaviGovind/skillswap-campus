// Empty shapes in the size of the real content, shown while the data is loading
export default function Skeleton({ className, count }) {
  return (
    <>
      <span className="sr-only" role="status">Loading</span>
      {Array.from({ length: count }, (_, i) => <div key={i} className={`skeleton ${className}`} />)}
    </>
  );
}
