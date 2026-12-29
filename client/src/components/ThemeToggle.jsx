import { useState } from 'react';

/** Switches light and dark. index.html applies the saved or system theme before first paint. */
export function ThemeToggle() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  const next = theme === 'dark' ? 'light' : 'dark';
  const label =
    next === 'dark'
      ? 'Chuyển sang giao diện tối'
      : 'Chuyển sang giao diện sáng';

  function change() {
    document.documentElement.dataset.theme = next;
    localStorage.setItem('clubflow.theme', next);
    setTheme(next);
  }

  return (
    <button
      type="button"
      className="app-button app-button--secondary app-button--icon"
      onClick={change}
      aria-label={label}
      title={label}
    >
      <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {next === 'dark' ? (
          <path d="M16.5 12.2A7 7 0 0 1 7.8 3.5a7 7 0 1 0 8.7 8.7Z" />
        ) : (
          <>
            <circle cx="10" cy="10" r="3.4" />
            <path d="M10 2.2v1.6M10 16.2v1.6M2.2 10h1.6M16.2 10h1.6M4.5 4.5l1.1 1.1M14.4 14.4l1.1 1.1M4.5 15.5l1.1-1.1M14.4 5.6l1.1-1.1" />
          </>
        )}
      </svg>
    </button>
  );
}
