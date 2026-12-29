/** Round marker of one step. Decorative: the step's text always states the same thing. */
export function StepMark({ state, number }) {
  return (
    <span className={`step-mark step-mark--${state}`} aria-hidden="true">
      {state === 'done' ? (
        <svg viewBox="0 0 14 14" fill="none">
          <path
            d="M2.5 7.5 5.5 10.5 11.5 3.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : state === 'warning' || state === 'failed' ? (
        '!'
      ) : (
        number
      )}
    </span>
  );
}
