/** Colours for code, without a library. */
import type { ReactNode } from "react";
import "./highlight.css";

const TS_KEYWORDS = new Set([
  "import",
  "from",
  "export",
  "default",
  "function",
  "const",
  "let",
  "var",
  "return",
  "if",
  "else",
  "for",
  "while",
  "type",
  "interface",
  "as",
  "new",
  "typeof",
  "async",
  "await",
  "throw",
  "true",
  "false",
  "null",
  "undefined",
  "boolean",
  "number",
  "string",
  "void",
]);

const CONSTANTS = new Set(["true", "false", "null", "undefined"]);

const TOKEN_RE =
  /(\/\/.*$|\/\*.*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|<\/?[A-Z][A-Za-z0-9]*|<\/?[a-z][a-z0-9-]*|\b[A-Za-z_$][A-Za-z0-9_$]*\b)/g;

/** One line of code with its words coloured: enough for TypeScript, JSON and YAML, and no more. */
export function highlight(content: string, language: string): ReactNode {
  if (!content) return "\u00A0";
  if (language === "text") return content;

  // YAML key: value highlighting
  if (language === "yaml") {
    const match = /^(\s*)([\w@./-]+)(:)(.*)$/.exec(content);
    if (match) {
      const [, indent, key, colon, rest] = match;
      return (
        <>
          {indent}
          <span className="code-tag">{key}</span>
          {colon}
          <span className="code-string">{rest}</span>
        </>
      );
    }
    return content;
  }

  // JSON key/value highlighting
  if (language === "json") {
    const match = /^(\s*)("(?:\\.|[^"\\])*")(\s*:\s*)(.*)$/.exec(content);
    if (match) {
      const [, indent, key, sep, rest] = match;
      return (
        <>
          {indent}
          <span className="code-tag">{key}</span>
          {sep}
          {highlight(rest, "ts")}
        </>
      );
    }
  }

  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  TOKEN_RE.lastIndex = 0;

  let m: RegExpExecArray | null;
  let keyIdx = 0;

  while ((m = TOKEN_RE.exec(content)) !== null) {
    if (m.index > lastIndex) {
      nodes.push(content.slice(lastIndex, m.index));
    }
    const tok = m[0];
    const after = content.slice(TOKEN_RE.lastIndex);

    let cls: string | null = null;
    if (tok.startsWith("//") || tok.startsWith("/*")) {
      cls = "code-comment";
    } else if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith("`")) {
      cls = "code-string";
    } else if (/^\d/.test(tok) || CONSTANTS.has(tok)) {
      cls = "code-constant";
    } else if (tok.startsWith("<")) {
      const prefix = tok.startsWith("</") ? "</" : "<";
      const tag = tok.slice(prefix.length);
      const tagCls = /^[A-Z]/.test(tag) ? "code-type" : "code-tag";
      nodes.push(prefix);
      nodes.push(
        <span key={keyIdx++} className={tagCls}>
          {tag}
        </span>,
      );
      lastIndex = TOKEN_RE.lastIndex;
      continue;
    } else if (TS_KEYWORDS.has(tok)) {
      cls = "code-keyword";
    } else if (/^\s*\(/.test(after)) {
      cls = "code-call";
    } else if (/^[A-Z][A-Za-z0-9_]*$/.test(tok)) {
      cls = "code-type";
    }

    if (cls) {
      nodes.push(
        <span key={keyIdx++} className={cls}>
          {tok}
        </span>,
      );
    } else {
      nodes.push(tok);
    }
    lastIndex = TOKEN_RE.lastIndex;
  }

  if (lastIndex < content.length) {
    nodes.push(content.slice(lastIndex));
  }

  return nodes;
}
