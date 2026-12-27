/** The pull request: its state and title, where it comes from, and your review. */
import { useState } from "react";
import { ArrowLeftIcon, GitMergeIcon, GitPullRequestIcon, InfoIcon } from "@primer/octicons-react";
import { PR } from "../review/pull-request";
import { useReview } from "../state/work";
import { CopyButton } from "../ui/atoms/copy-button";
import { when } from "../ui/lib/time";
import { Counts } from "../ui/molecules/counts";
import { ReviewMenu } from "./review-menu";

const total = (of: "additions" | "deletions") => PR.files.reduce((sum, f) => sum + f[of], 0);

function Branches() {
  const opened = useReview((r) => r.opened);
  return (
    <div className="branches">
      <span>
        <strong>{PR.author}</strong> opened it {when(opened)}
      </span>
      <span className="branch mono">{PR.base}</span>
      <ArrowLeftIcon size={14} aria-label="from" />
      <span className="branch mono">{PR.head}</span>
      <CopyButton text={PR.head} what="Copy the branch name" />
      <Counts additions={total("additions")} deletions={total("deletions")} withSquares />
    </div>
  );
}

export function PullRequestBar() {
  const merged = useReview((r) => r.merged);
  const [about, setAbout] = useState(false);
  return (
    <>
      <div className="pr-bar">
        <span className="state" data-merged={merged || undefined}>
          {merged ? <GitMergeIcon size={13} /> : <GitPullRequestIcon size={13} />}
          {merged ? "Merged" : "Open"}
        </span>
        <h1 title={PR.title}>
          {PR.title} <span className="soft">#{PR.number}</span>
        </h1>
        <button
          type="button"
          className="icon-btn"
          aria-expanded={about}
          aria-label="Branches"
          title="Who opened it, and its branches"
          onClick={() => setAbout(!about)}
        >
          <InfoIcon size={15} />
        </button>
        <ReviewMenu />
      </div>
      {about ? <Branches /> : null}
    </>
  );
}
