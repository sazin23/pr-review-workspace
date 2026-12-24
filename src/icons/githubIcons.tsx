import type { ComponentType } from "react";
import type { JaliIcon, JaliIconProps, JaliIcons } from "jali-layout/react";
import {
  ArrowLeftIcon,
  CheckIcon,
  ChecklistIcon,
  ColumnsIcon,
  CommentDiscussionIcon,
  CommentIcon,
  FileDiffIcon,
  FileDirectoryIcon,
  FileIcon,
  FoldIcon,
  GitCommitIcon,
  GrabberIcon,
  InfoIcon,
  KebabHorizontalIcon,
  LinkExternalIcon,
  LinkIcon,
  NoteIcon,
  PinIcon,
  PlusIcon,
  ScreenFullIcon,
  ScreenNormalIcon,
  SidebarCollapseIcon,
  SidebarExpandIcon,
  SyncIcon,
  VersionsIcon,
  XCircleFillIcon,
  XIcon,
  type IconProps,
} from "@primer/octicons-react";

/**
 * Adapts a @primer/octicons-react icon to Jali's JaliIcon contract
 * (`{ size, className, "aria-hidden" }`).
 */
export function asJaliIcon(Octicon: ComponentType<IconProps>): JaliIcon {
  function AdaptedOcticon({ size, className, "aria-hidden": ariaHidden }: JaliIconProps) {
    const px = typeof size === "number" ? size : 14;
    return <Octicon size={px} className={className} aria-hidden={ariaHidden ?? true} />;
  }
  AdaptedOcticon.displayName = `JaliOcticon(${Octicon.displayName ?? Octicon.name ?? "Icon"})`;
  return AdaptedOcticon;
}

/**
 * Replaces Jali's built-in pane/tab/menu chrome icons with official GitHub Octicons.
 */
export const githubJaliIcons: Partial<JaliIcons> = {
  close: asJaliIcon(XIcon),
  maximise: asJaliIcon(ScreenFullIcon),
  restore: asJaliIcon(ScreenNormalIcon),
  fullScreen: asJaliIcon(ScreenFullIcon),
  exitFullScreen: asJaliIcon(ScreenNormalIcon),
  tuck: asJaliIcon(SidebarCollapseIcon),
  putBack: asJaliIcon(SidebarExpandIcon),
  newTab: asJaliIcon(PlusIcon),
  more: asJaliIcon(KebabHorizontalIcon),
  menu: asJaliIcon(KebabHorizontalIcon),
  popOut: asJaliIcon(LinkExternalIcon),
  current: asJaliIcon(CheckIcon),
  fold: asJaliIcon(FoldIcon),
  grip: asJaliIcon(GrabberIcon),
  follow: asJaliIcon(LinkIcon),
  keep: asJaliIcon(PinIcon),
  pin: asJaliIcon(PinIcon),
  activityError: asJaliIcon(XCircleFillIcon),
  defaultKind: asJaliIcon(FileIcon),
  openBeside: asJaliIcon(ColumnsIcon),
  addToTabs: asJaliIcon(VersionsIcon),
  back: asJaliIcon(ArrowLeftIcon),
  reset: asJaliIcon(SyncIcon),
};

/**
 * Per-pane-kind Octicons passed to definePane({ icon }).
 */
export const paneIcons = {
  prOverview: asJaliIcon(NoteIcon),
  prMeta: asJaliIcon(InfoIcon),
  commentsFeed: asJaliIcon(CommentDiscussionIcon),
  fileTree: asJaliIcon(FileDirectoryIcon),
  fileDiff: asJaliIcon(FileDiffIcon),
  thread: asJaliIcon(CommentIcon),
  checks: asJaliIcon(ChecklistIcon),
  commitList: asJaliIcon(GitCommitIcon),
};
