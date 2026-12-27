/** A comment's words, with `code` and **bold** drawn as such. The demo's comments use nothing more of Markdown. */
export function RichText({ children }: { children: string }) {
  return children.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/).map((part, i) => {
    if (/^`.+`$/.test(part)) {
      return (
        <code key={i} className="gh-inline-code">
          {part.slice(1, -1)}
        </code>
      );
    }
    return /^\*\*.+\*\*$/.test(part) ? <strong key={i}>{part.slice(2, -2)}</strong> : part;
  });
}
