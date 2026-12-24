import type { ReactNode } from "react";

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

/**
 * Lightweight GitHub PrettyLights (Light Default) tokenizer for TSX/TS/JSON/YAML diff lines.
 * Uses exact GitHub `.pl-*` classes:
 *  - .pl-c  (#6e7781) comments
 *  - .pl-k  (#cf222e) keywords
 *  - .pl-s  (#0a3069) strings
 *  - .pl-c1 (#0550ae) numbers, booleans, constants
 *  - .pl-en (#8250df) function / method calls & definitions
 *  - .pl-ent (#116329) HTML/JSX tags & YAML/JSON keys
 *  - .pl-v  (#953800) PascalCase types & components
 */
export function highlightGitHubLine(content: string, language: string): ReactNode {
  if (!content) return "\u00A0";

  // YAML key: value highlighting
  if (language === "yaml") {
    const match = /^(\s*)([\w@./-]+)(:)(.*)$/.exec(content);
    if (match) {
      const [, indent, key, colon, rest] = match;
      return (
        <>
          {indent}
          <span className="pl-ent">{key}</span>
          {colon}
          <span className="pl-s">{rest}</span>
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
          <span className="pl-ent">{key}</span>
          {sep}
          {highlightGitHubLine(rest, "ts")}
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
      cls = "pl-c";
    } else if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith("`")) {
      cls = "pl-s";
    } else if (/^\d/.test(tok) || CONSTANTS.has(tok)) {
      cls = "pl-c1";
    } else if (tok.startsWith("<")) {
      const prefix = tok.startsWith("</") ? "</" : "<";
      const tag = tok.slice(prefix.length);
      const tagCls = /^[A-Z]/.test(tag) ? "pl-v" : "pl-ent";
      nodes.push(prefix);
      nodes.push(
        <span key={keyIdx++} className={tagCls}>
          {tag}
        </span>,
      );
      lastIndex = TOKEN_RE.lastIndex;
      continue;
    } else if (TS_KEYWORDS.has(tok)) {
      cls = "pl-k";
    } else if (/^\s*\(/.test(after)) {
      cls = "pl-en";
    } else if (/^[A-Z][A-Za-z0-9_]*$/.test(tok)) {
      cls = "pl-v";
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
