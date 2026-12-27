# Findings: what building Margin taught us about Jali's public API

Margin uses only the public API of `jali-layout` 0.4.0. Each finding says what the app wanted, what happened, what the app does instead, and a suggested change. The most important come first.

## 1. Moving a pane makes others lose their scroll, and fade in as if new

**Wanted.** Drag a pane somewhere else, and have the rest stay as they were.

**What happened.** A move can change the order of the panes in the page. React then takes some of them out and puts them back. The browser forgets how far they were scrolled, and plays the fade a new pane gets. A long diff jumps to its top because a pane beside it moved.

**Workaround.** `src/workspace/drop-patch.ts` puts the scroll back before the next paint, and plays the slide itself. It covers drops only: a keyboard move or a layout switch still has the bug.

**Suggested change.** Keep the panes in one order in the page, whatever the layout. Reported as [#231](https://github.com/ramiz-rahman/jali/issues/231), with a fix in [#232](https://github.com/ramiz-rahman/jali/pull/232).

## 2. A changed param counts as leaving the object, so Jali asks about the draft

**Wanted.** A comments pane with a filter ("All" or "Mine") in the link, so a copied address shows the same list.

**What happened.** The filter was a param. With a half-written comment in the pane, changing it was refused (`reason: "unsaved"`), and the person was asked whether to discard the comment. It is the same even when the kind's `identity` says that both are one object.

**Workaround.** The filter, the sort order and the draft are pane state (`usePaneState`). They come back after a reload, but they are not in the link.

**Suggested change.** Ask about unsaved work only when `identity` changes. If params are meant to count, say so in the unsaved work guide, beside the advice on what to make a param.

## 3. `follow` sees only the selection, so a richer answer has to come from outside

**Wanted.** Beside the file list, the thread pane shows the selected file's own thread: the one last read there, or else its first open one.

**What happened.** `follow(selected)` gets the selected file and nothing else. Which thread to show depends on the app's state, which isn't in the ref.

**Workaround.** `follow` calls `threadFor(path)`, which reads the app's stores directly (`src/workspace/moves.ts`). Going straight to a thread takes three steps in the right order: open it, remember it as that file's last, then select the file, so that `follow` gives the same thread back.

**Suggested change.** Show in the Following guide that `follow` may read a store, and when it runs. Better, let a selection carry a hint for its followers: `select(listId, ref, { followers: { thread: threadRef } })`.

## 4. The `layout` event can't tell a drop from other changes

**Wanted.** Know that a pane was just dropped, for finding 1's workaround.

**What happened.** The event names the action behind a change, but a drag, a divider and a pane that follows its list all arrive with no `action`.

**Workaround.** The app watches for the pointer's release while a pane is being dragged, and takes the next `layout` event before the next frame to be the drop.

**Suggested change.** Name gestures too: `action: "drop"` and `action: "resize"`. Markets' finding 2 asks for the same kind of thing.

## What worked as hoped

- **Following.** Two panes follow the file list with one line each in the layout. A reply half written holds its pane still while the diff moves on, with no code of ours.
- **Drafts.** `usePaneState` and `useUnsaved` keep a draft through folds, layout switches and reloads, and ask before it is lost.
- **Narrow windows.** Minimum widths and `priority: "supporting"` were enough for every width from 360 to 2200px. There is no layout code for phones.
- **Testing.** `testJaliOptions` runs the real workspace in memory, with its address, so most of the behaviour is tested without a browser.
