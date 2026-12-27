import {
  createJali,
  type ActionResult,
  type Feature,
  type Jali,
  type JaliOptions,
  type LocationPort,
  type PaneErrorInfo,
} from 'jali-layout'
import { chooser } from 'jali-layout/chooser'
import { palette } from 'jali-layout/palette'
import { persistLayout } from 'jali-layout/persist'
import { pressed } from 'jali-layout/pressed'
import { settings } from 'jali-layout/settings'
import { urlSync } from 'jali-layout/url'
import { checksKind } from '../panes/checks'
import { commitList } from '../panes/commitList'
import { goToPane } from './paneActions'
import { DEFAULT_PR, type PrContext } from '../data/prFixture'
import { buildPrPresets, prPanes } from './presets'

export type TopTabId = 'overview' | 'commits' | 'checks' | 'files' | null

export interface CreatePrJaliOptions {
  pr?: PrContext
  location?: LocationPort
  onPaneError?: (error: unknown, info: PaneErrorInfo) => void
  overrides?: Partial<JaliOptions>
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
  return goToPane(
    jali,
    'commits',
    commitList({ repo: pr.repo, number: pr.number })
  )
}

export function activateChecksTab(
  jali: Jali<any, any>,
  pr: PrContext = DEFAULT_PR
): ActionResult {
  return goToPane(
    jali,
    'checks',
    checksKind({ repo: pr.repo, number: pr.number })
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
    // Each layout comes back as the person left it. Reset layout goes back to its design.
    persistLayout(),
    palette(),
    settings(),
    chooser(),
    pressed(),
  ]

  const overrideFeatures = options.overrides?.features ?? []

  return createJali({
    // Also names what is saved on the device: layouts, drafts and settings
    id: 'review',
    name: `PR #${pr.number}`,
    panes: [...prPanes],
    presets,
    preset: 'triage',
    gap: 6,
    inset: 6,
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
