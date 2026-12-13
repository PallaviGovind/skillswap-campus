import { useEffect } from "react";

// A short message at the bottom of the page. Good news leaves by itself, an error stays until you close it.
export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (toast?.type !== "success") return;
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  // The outer box is always there, so screen readers notice when a message appears in it
  return (
    <div className="toast-area" role="status">
      {toast && (
        <div key={toast.id} className={`toast ${toast.type}`}>
          {toast.text}
          <button className="link" onClick={onClose}>Close</button>
        </div>
      )}
    </div>
  );
}
