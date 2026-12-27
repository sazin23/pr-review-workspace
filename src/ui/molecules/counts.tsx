/** How much a change adds and removes. */
import "./counts.css";

/** Five squares, shared between lines added and removed. */
function squares(additions: number, deletions: number): ("add" | "del")[] {
  const total = additions + deletions;
  if (total === 0) return [];
  const add = Math.round((additions / total) * 5);
  return Array.from({ length: 5 }, (_, i) => (i < add ? "add" : "del"));
}

/** Lines added and removed: +101 −3, with the squares where there is room for them. */
export function Counts({
  additions,
  deletions,
  withSquares = false,
}: {
  additions: number;
  deletions: number;
  withSquares?: boolean;
}) {
  return (
    <span className="counts mono">
      <span className="tone-good">+{additions}</span>
      {deletions > 0 ? <span className="tone-bad">−{deletions}</span> : null}
      {withSquares ? (
        <span className="counts-squares" aria-hidden="true">
          {squares(additions, deletions).map((kind, i) => (
            <span key={i} data-kind={kind} />
          ))}
        </span>
      ) : null}
    </span>
  );
}
