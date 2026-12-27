# PR Review Workspace

A rework of the GitHub Pull Request review page built with **[Jali (`jali-layout`)](https://jali.ramizrahman.com/)**.

Instead of jumping back and forth between separate Overview, Commits, Checks, and Files Changed pages, every part of a pull request lives in resizable, rearrangeable panes—while keeping GitHub's familiar Primer look (light and dark) and top navigation.

## What You Can Do

- **Switch between review layouts:**
  - **Triage (Overview):** PR summary, comments, checks, and reviewers side by side.
  - **Deep Audit (Files changed):** File tree on the left, code diff in the middle (following the selected file), and the active review thread with a compact tab shelf on the right.
  - **Cross-File Compare:** Two diffs side by side on top, commits and comments below, and a tab stack on the right. Click **Pin to Compare** on any diff pane to jump right in.
- **Smart top tabs:** Clicking **Commits** or **Checks** focuses or unfolds the pane if it is already open, or opens it beside your active pane without tearing down your layout.
- **Resize panes and page width:** Drag dividers between panes, drag headers to split or tab panes, or drag the left and right outer edges of the workspace to widen or narrow the centered layout (double-click an outer edge to reset to GitHub's 1280px width).
- **Keep your work safe:** Unsaved comment and thread reply drafts are protected by Jali's unsaved guard, and file diff scroll positions are preserved across folds and layout switches.
- **Send one review:** Choose **Start a review** on a comment, and your comments wait until you finish the review. They stay on this device through a reload, with your viewed files and replies.
- **Review file by file:** Pick a file and its thread comes with it. Go through the unresolved threads with the arrows, and each one brings its file and line. Marking a file as viewed (or pressing `V`) moves on to the next one.
- **Your layout is remembered:** Each layout comes back as you left it. **Reset** goes back to its original arrangement.
- **Shareable URLs & keyboard shortcuts:** Layout state syncs to the URL (with Back/Forward support). Press `⌘K` / `Ctrl+K` for the command palette, or `F6` to jump between panes.
- **Automatic mobile layout:** Narrow screens automatically fold lower-priority panes first and switch to a single-pane view below 600px.

## Tech Stack

- React 19 + TypeScript
- `jali-layout` (`0.4.0`) for tiling, resizing, tab-folding, presets, URL sync, and command palette
- `@primer/octicons-react` + GitHub Primer light CSS tokens
- Vite 6 + Vitest + React Testing Library

## Getting Started

```bash
pnpm install
pnpm dev
```

Open the local URL shown in your terminal (default `http://localhost:5178`).

## Scripts

```bash
pnpm dev        # Start the dev server
pnpm test       # Run the deterministic Jali layout and guard tests
pnpm test:e2e   # Run the browser tests (needs Google Chrome)
pnpm typecheck  # Run TypeScript type checking
pnpm build      # Typecheck and build for production
```

