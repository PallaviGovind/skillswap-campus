// Shown when there is nothing to list: says why, and offers the next step
export default function Empty({ title, children, action, onAction }) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      <p>{children}</p>
      {action && <button onClick={onAction}>{action}</button>}
    </div>
  );
}
