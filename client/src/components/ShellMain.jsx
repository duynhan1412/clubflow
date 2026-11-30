/** The shell's single main landmark for pages that do not render their own. */
export function ShellMain({ children }) {
  return (
    <main id="main-content" className="app-page" tabIndex={-1}>
      {children}
    </main>
  );
}
