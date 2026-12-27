/** A person, as a small round mark. */
import "./avatar.css";

/** A person's first two letters. Their name is always beside it, or its label. */
export function Avatar({ name, label }: { name: string; label?: string }) {
  return (
    <span className="avatar" title={label} role={label ? "img" : undefined} aria-label={label} aria-hidden={!label}>
      {name.slice(0, 2)}
    </span>
  );
}
