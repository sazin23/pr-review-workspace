/** The top bar: the app's name, the project, search and the theme. */
import { MoonIcon, SearchIcon, SunIcon } from "@primer/octicons-react";
import { useJali, useJaliShortcut, useJaliTheme } from "jali-layout/react";
import { PR } from "../review/pull-request";
import { Avatar } from "../ui/atoms/avatar";
import { Logo } from "../ui/atoms/logo";

export function TopBar() {
  const jali = useJali();
  const keys = useJaliShortcut("palette.toggle");
  const other = useJaliTheme() === "dark" ? "light" : "dark";
  return (
    <div className="top-bar">
      <span className="brand">
        <Logo />
        Margin
      </span>
      <span className="project">
        {PR.owner} / <strong>{PR.repo}</strong>
      </span>
      <button type="button" className="search" onClick={() => jali.dialogs.openPalette()}>
        <SearchIcon size={15} />
        <span className="search-name">Search commands</span>
        <kbd className="wide-only mono">{keys}</kbd>
      </button>
      <button
        type="button"
        className="icon-btn"
        aria-label={`Switch to the ${other} theme`}
        title={`Switch to the ${other} theme`}
        onClick={() => jali.actions.changeSettings({ theme: other })}
      >
        {other === "light" ? <SunIcon size={16} /> : <MoonIcon size={16} />}
      </button>
      <Avatar name={PR.viewer} label={`You are ${PR.viewer}`} />
    </div>
  );
}
