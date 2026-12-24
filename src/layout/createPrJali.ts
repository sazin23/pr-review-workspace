import {
  createJali,
  type ActionResult,
  type Feature,
  type Jali,
  type JaliOptions,
  type LocationPort,
  type ObjectRef,
  type PaneErrorInfo,
} from 'jali-layout'
import { chooser } from 'jali-layout/chooser'
import { palette } from 'jali-layout/palette'
import { pressed } from 'jali-layout/pressed'
import { settings } from 'jali-layout/settings'
import { urlSync } from 'jali-layout/url'
import { checksKind } from '../panes/checks'
import { commitList } from '../panes/commitList'
import { fileDiff } from '../panes/fileDiff'
import {
  DEFAULT_FAILING_RUN_ID,
  DEFAULT_PR,
  buildPrPresets,
  prPanes,
  type PrContext,
} from './presets'

export type TopTabId = 'overview' | 'commits' | 'checks' | 'files' | null

export interface CreatePrJaliOptions {
  pr?: PrContext
  location?: LocationPort
  onPaneError?: (error: unknown, info: PaneErrorInfo) => void
  overrides?: Partial<JaliOptions>
}

/**
 * Reveal a pane if it is already mounted (shown, tabbed, folded, or tucked) without tearing down
 * existing splits. If not present in the layout at all, open it beside the currently focused pane.
 */
export function revealOrOpenPane(
  jali: Jali<any, any>,
  paneId: string,
  ref: ObjectRef
): ActionResult {
  const model = jali.model()
  const byId = model.pane(paneId)
  const existing = byId ?? model.paneOf(ref)
  if (existing) {
    if (existing.where === 'tucked') {
      jali.actions.putBack(existing.id)
    }
    return jali.actions.focus(existing.id)
  }
  const source = jali.get().view.focused ?? model.panes[0]?.id
  if (!source) {
    return { ok: false, reason: 'not-found' }
  }
  return jali.actions.openBeside(source, ref)
}

/**
 * Open a fileDiff canonically: if any open pane already shows the same (repo, number, path),
 * focus/reveal it instead of duplicating; otherwise open it beside sourcePaneId.
 */
export function openCanonicalFileDiff(
  jali: Jali<any, any>,
  sourcePaneId: string,
  path: string,
  pr: PrContext = DEFAULT_PR,
  mode: 'unified' | 'split' = 'unified'
): ActionResult {
  const ref = fileDiff({ repo: pr.repo, number: pr.number, path, mode })
  const existing = jali.model().paneOf(ref)
  if (existing) {
    if (existing.where === 'tucked') {
      jali.actions.putBack(existing.id)
    }
    return jali.actions.focus(existing.id)
  }
  return jali.actions.openBeside(sourcePaneId, ref)
}

export function activateOverviewTab(jali: Jali<any, any>): ActionResult {
  return jali.actions.preset('triage')
}

export function activateFilesChangedTab(jali: Jali<any, any>): ActionResult {
  return jali.actions.preset('deep-audit')
}

export function activateCommitsTab(
  jali: Jali<any, any>,
  pr: PrContext = DEFAULT_PR
): ActionResult {
  return revealOrOpenPane(
    jali,
    'commits',
    commitList({ repo: pr.repo, number: pr.number })
  )
}

export function activateChecksTab(
  jali: Jali<any, any>,
  pr: PrContext = DEFAULT_PR
): ActionResult {
  return revealOrOpenPane(
    jali,
    'checks',
    checksKind({
      repo: pr.repo,
      number: pr.number,
      runId: DEFAULT_FAILING_RUN_ID,
    })
  )
}

/**
 * Synchronize top sub-tab highlighting with Jali's active preset and focused pane so there are
 * never state mismatches (e.g., Overview is never highlighted while Cross-File Compare is active).
 */
export function deriveActiveTopTab(
  presetId: string | undefined,
  focusedPaneId: string | undefined,
  focusedKind: string | undefined
): TopTabId {
  if (focusedPaneId === 'commits' || focusedKind === 'commitList')
    return 'commits'
  if (focusedPaneId === 'checks' || focusedKind === 'checks') return 'checks'
  if (presetId === 'triage') return 'overview'
  if (presetId === 'deep-audit') return 'files'
  // In Cross-File Compare (or custom non-matching presets), avoid mis-highlighting Overview/Files
  return null
}

export function createPrJali(options: CreatePrJaliOptions = {}) {
  const pr = options.pr ?? DEFAULT_PR
  const presets = buildPrPresets(pr)

  const baseFeatures: Feature[] = [
    urlSync({
      sizes: 'local',
      ...(options.location ? { location: options.location } : {}),
    }),
    palette(),
    settings(),
    chooser(),
    pressed(),
  ]

  const overrideFeatures = options.overrides?.features ?? []

  return createJali({
    id: 'gh-pr',
    name: `PR #${pr.number}`,
    panes: [...prPanes],
    presets,
    preset: 'triage',
    gap: 6,
    inset: 6,
    pageTheme: false,
    phone: { below: 600 },
    onPaneError:
      options.onPaneError ??
      ((error, info) => {
        console.error(
          `[PR Workspace] Pane "${info.pane ?? 'peek'}" (${info.ref.kind}) failed:`,
          error
        )
      }),
    commands: [
      {
        id: 'pr.reveal.commits',
        title: 'Reveal Commits pane',
        group: 'Layout',
        run: (inst) => {
          activateCommitsTab(inst, pr)
        },
      },
      {
        id: 'pr.reveal.checks',
        title: 'Reveal Checks pane',
        group: 'Layout',
        run: (inst) => {
          activateChecksTab(inst, pr)
        },
      },
      {
        id: 'pr.auto-layout',
        title: 'Auto-arrange PR workspace panes',
        group: 'Layout',
        run: (inst) => {
          inst.actions.autoLayout()
        },
      },
    ],
    ...options.overrides,
    features: [...baseFeatures, ...overrideFeatures],
  })
}

export type PrJali = ReturnType<typeof createPrJali>
