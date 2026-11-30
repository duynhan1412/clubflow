export function PageHeader({ title, eyebrow, children }) {
  return (
    <div className="page-header">
      {eyebrow ? <p className="page-header__eyebrow">{eyebrow}</p> : null}
      <h1>{title}</h1>
      {children ? <div className="page-header__body">{children}</div> : null}
    </div>
  );
}
