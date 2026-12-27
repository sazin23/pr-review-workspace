/** What a pull request is made of, in this app. Plain data: no React and no Jali. */

export type FileStatus = "added" | "modified" | "removed";

export interface DiffLine {
  type: "context" | "add" | "del";
  oldLine?: number;
  newLine?: number;
  content: string;
}

export interface DiffHunk {
  header: string;
  lines: DiffLine[];
}

export interface ChangedFile {
  path: string;
  dir: string;
  name: string;
  status: FileStatus;
  additions: number;
  deletions: number;
  language: string;
  hunks: DiffHunk[];
}

export interface Commit {
  sha: string;
  title: string;
  body: string;
  author: string;
  at: number;
  files: string[];
}

export type Outcome = "success" | "failure" | "skipped" | "running";

export interface Annotation {
  path: string;
  line: number;
  title: string;
  message: string;
}

export interface Check {
  id: string;
  suite: string;
  name: string;
  outcome: Outcome;
  /** Merging waits for it */
  required: boolean;
  duration: string;
  logs: string[];
  annotation?: Annotation;
  /** What running it again gives. Without one, it ends the same way. */
  again?: { outcome: Outcome; duration: string; logs: string[] };
}

export type Role = "Author" | "Reviewer" | "Collaborator" | "Bot";

/** Something someone wrote. `at` is when, in milliseconds. */
export interface Said {
  id: string;
  author: string;
  role: Role;
  at: number;
  body: string;
}

export interface Comment extends Said {
  /** The thread this comment is about */
  threadId?: string;
}

/** A place in a file. Deleted lines count in the old file, all others in the new one. */
export interface Place {
  path: string;
  side: "old" | "new";
  line: number;
}

export interface Thread extends Place {
  id: string;
  resolved: boolean;
  replies: Said[];
}

export interface Label {
  name: string;
  tone: "blue" | "purple" | "green";
}

/** Its times are counted from your first visit (state/work.ts), so the story is as fresh for everyone who opens it. */
export interface PullRequest {
  /** You, in this story: a reviewer */
  viewer: string;
  owner: string;
  repo: string;
  number: number;
  title: string;
  author: string;
  opened: number;
  base: string;
  head: string;
  about: string;
  points: { text: string; sub?: string[] }[];
  issue: string;
  people: string[];
  labels: Label[];
  files: ChangedFile[];
  commits: Commit[];
  checks: Check[];
  comments: Comment[];
  threads: Thread[];
}

export type Verdict = "comment" | "approve" | "request-changes";
