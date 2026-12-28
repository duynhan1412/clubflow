/** `aside` holds the page's status badge or main action, beside the title on wide screens. */
export function PageHeader({ title, eyebrow, aside, children }) {
  return (
    <div className="page-header">
      <div className="page-header__copy">
        {eyebrow ? <p className="page-header__eyebrow">{eyebrow}</p> : null}
        <h1>{title}</h1>
        {children ? <div className="page-header__body">{children}</div> : null}
      </div>
      {aside ?? null}
    </div>
  );
}
