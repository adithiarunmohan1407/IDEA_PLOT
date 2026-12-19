// Re-mounts on every navigation → plays the page enter animation.
export default function Template({ children }) {
  return <div className="page-enter">{children}</div>;
}
