import { useState } from "react";

const MOON = <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4 7 7 0 0 0 20 14.5Z" />;
const SUN = (
  <>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
  </>
);

// Switches between light and dark. All colours are CSS variables, so changing data-theme is enough.
export default function ThemeButton() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  const next = theme === "dark" ? "light" : "dark";

  const change = () => {
    document.documentElement.dataset.theme = next;
    localStorage.setItem("theme", next); // index.html reads this on the next visit
    setTheme(next);
  };

  return (
    <button className="theme" onClick={change} aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">{theme === "dark" ? SUN : MOON}</svg>
    </button>
  );
}
