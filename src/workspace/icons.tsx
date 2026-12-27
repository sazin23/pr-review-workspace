/** Octicons for Jali's controls and for each pane. */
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

/** An Octicon as Jali asks for an icon. */
function asJaliIcon(Octicon: ComponentType<IconProps>): JaliIcon {
  function AdaptedOcticon({ size, className, "aria-hidden": ariaHidden }: JaliIconProps) {
    return <Octicon size={typeof size === "number" ? size : 14} className={className} aria-hidden={ariaHidden ?? true} />;
  }
  AdaptedOcticon.displayName = `JaliOcticon(${Octicon.displayName ?? Octicon.name ?? "Icon"})`;
  return AdaptedOcticon;
}

export const jaliIcons: Partial<JaliIcons> = {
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

export const paneIcons = {
  overview: asJaliIcon(NoteIcon),
  details: asJaliIcon(InfoIcon),
  comments: asJaliIcon(CommentDiscussionIcon),
  files: asJaliIcon(FileDirectoryIcon),
  diff: asJaliIcon(FileDiffIcon),
  thread: asJaliIcon(CommentIcon),
  checks: asJaliIcon(ChecklistIcon),
  commits: asJaliIcon(GitCommitIcon),
};
