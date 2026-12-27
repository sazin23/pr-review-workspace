/** Where the person writes: Write and Preview, Bold and Code, and the buttons its pane gives it. */
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { BoldIcon, CodeIcon } from "@primer/octicons-react";
import { RichText } from "../atoms/rich-text";
import "./composer.css";

/**
 * A field to write a comment in, with a preview. Bold and Code wrap what is selected. ⌘↵ (Ctrl+Enter) sends it;
 * `children` are the buttons that do.
 */
export function Composer({
  label,
  value,
  note,
  onChange,
  onSend,
  children,
}: {
  label: string;
  value: string;
  note: string;
  onChange(value: string): void;
  onSend(): void;
  children: ReactNode;
}) {
  const [previewing, setPreviewing] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const id = useId();

  const wrap = (mark: string) => {
    const el = field.current;
    if (!el) return;
    const { selectionStart: from, selectionEnd: to } = el;
    onChange(value.slice(0, from) + mark + value.slice(from, to) + mark + value.slice(to));
    // Once React has put the new text in, the words that were selected still are
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(from + mark.length, to + mark.length);
    });
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Enter" || !(e.metaKey || e.ctrlKey)) return;
    e.preventDefault(); // claimed: Jali leaves this key alone
    onSend();
  };

  return (
    <div className="composer">
      <div className="composer-bar">
        <div className="segmented" role="group" aria-label={`${label}: write or preview`}>
          <button type="button" aria-pressed={!previewing} onClick={() => setPreviewing(false)}>
            Write
          </button>
          <button type="button" aria-pressed={previewing} onClick={() => setPreviewing(true)}>
            Preview
          </button>
        </div>
        {previewing ? null : (
          <div className="composer-marks">
            <button type="button" className="icon-btn" aria-label="Bold" title="Bold" onClick={() => wrap("**")}>
              <BoldIcon size={15} />
            </button>
            <button type="button" className="icon-btn" aria-label="Code" title="Code" onClick={() => wrap("`")}>
              <CodeIcon size={15} />
            </button>
          </div>
        )}
      </div>
      {previewing ? (
        <p className="composer-preview">
          {value.trim() ? <RichText>{value}</RichText> : "Nothing to preview yet."}
        </p>
      ) : (
        <textarea
          ref={field}
          aria-label={label}
          aria-describedby={id}
          placeholder={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
        />
      )}
      <div className="composer-foot">
        <span id={id} className="soft">
          {note}
        </span>
        <div className="actions">{children}</div>
      </div>
    </div>
  );
}
