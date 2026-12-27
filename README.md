# Margin: a Jali example

A place to review a pull request, built on [`jali-layout`](https://jali.ramizrahman.com/). The files, the diff, its threads, the checks and the comments sit side by side in panes, so you never leave one to look at another. Pick a file, and its diff and its thread come with it. What you were writing stays where it was.

It shows three things about Jali: panes that **follow** a list, **layouts made for a task** (sorting out, reading closely, comparing), and **unsaved work** that no click loses.

The pull request is made up, and the app says so in its status line: a ferry terminal's departure board gets live delays. So are the people, the checks and the harbour.

**Left out on purpose:** opening real pull requests, accounts, a server, and editing code. Everything you do stays on this device, and "Start over" in ⌘K forgets it.

**Try it:** https://sazin23.github.io/pr-review-workspace/

## Run it

```sh
pnpm install
pnpm dev       # http://localhost:5178
```

`pnpm build` checks the types and builds a static site into `dist/`.

## What to try

- Choose **Files changed**. Press J and K in the file list: the diff and the thread follow. Press V to mark a file as viewed and go on to the next.
- Press the arrows in the thread pane. Each open thread brings its file, with its line in view.
- Point at a line in the diff and press **+** to start a thread there. With a finger, tap the line's number.
- Resolve a thread: it offers the next one, and after the last, your review.
- Write half a reply, then pick another file. The diff moves on; the thread waits with your words. Close the thread pane, and Jali asks first.
- Press **Start a review** on a few replies, reload the page, then **Finish review**: they are sent together.
- Press **Compare…** on a diff and choose another file: the two sit side by side, each kept in place.
- In **Checks**, press **Run failed again**. The terminal tablet passes, and the pull request can be merged, unless your review asked for changes.
- Drag a pane by its header, or a divider. Drag the page's outer edges to make it wider. **Tidy** arranges what is open; **Reset** goes back to the layout as designed.
- Press ⌘K for every command, or type a file's name there to open it. F6 goes from pane to pane.
- Copy the address into another window: the same layout, file and thread.
- Make the window as narrow as a phone: one pane at a time, with a switcher.

## How it is built

Each layer imports only from the ones above it in this table, except `ui/`, which knows only the app's types.

| Folder           | What is in it                                                                                               |
| ---------------- | ----------------------------------------------------------------------------------------------------------- |
| `src/review/`    | The pull request: its types, its diff, the file tree, and places in the code. No React, no Jali.             |
| `src/state/`     | What the person did (`work.ts`) and how they look at it (`view.ts`), kept on this device.                    |
| `src/ui/`        | Shared parts: `atoms/`, `molecules/` and helpers in `lib/`.                                                  |
| `src/workspace/` | Jali: the panes' refs, the three layouts, the commands, and the moves every pane and button makes.           |
| `src/panes/`     | The eight pane kinds, each a folder with its styles beside it. No pane imports another.                      |
| `src/shell/`     | The bars round the panes, the page's width, and the review box.                                              |
| `src/styles/`    | The theme and the type scale (`tokens.css`), what everything shares, and Jali's parts as Margin tunes them.  |

`src/create-margin-jali.ts` puts the kinds, the layouts and the commands together.

- **One way to go somewhere.** `goTo` in `workspace/moves.ts` brings a pane to the front if it is open, and opens it beside the current one if not. Every tab, link and command uses it.
- **Drafts and filters are pane state, not params.** To Jali, a changed param is another object, so it would ask about the draft. [FINDINGS.md](FINDINGS.md) says more.
- **`workspace/drop-patch.ts` is temporary.** It works round a bug in jali-layout 0.4.0 ([jali#231](https://github.com/ramiz-rahman/jali/issues/231)) and goes when a release has the fix.

[FINDINGS.md](FINDINGS.md) lists what was hard to do with Jali, and a suggested change for each.

## Tests

```sh
pnpm test       # the pull request, the layouts, following, unsaved work, and the type scale
pnpm test:e2e   # in Google Chrome
```

- `src/review/review.test.ts`: the made-up pull request agrees with itself, and the diff is read as git prints it.
- `src/margin.test.tsx`: the layouts, what follows what, drafts, reviews and checks.
- `src/styles/styles.test.ts`: every text size is on the scale, none under 11px, and the shared parts import only downward.
- `e2e/margin.spec.ts`: a review from start to finish, the keys, a dropped pane, the page's width, a reload and a phone.
- `e2e/quality.spec.ts`: the checks Jali's examples share, on every layout in both themes: accessibility (axe), and every width from 360 to 2200px. Any console error or warning fails a test.

## Licences

The icons are [Primer Octicons](https://github.com/primer/octicons) (MIT). `e2e/quality.ts` is copied from Jali's examples (Apache-2.0). Margin's name, mark and pull request are its own.
