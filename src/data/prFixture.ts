export type FileStatus = "added" | "modified" | "removed" | "renamed";

export interface DiffLine {
  type: "context" | "add" | "del";
  oldLine?: number;
  newLine?: number;
  content: string;
}

export interface DiffHunk {
  header: string;
  oldStart: number;
  newStart: number;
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
  threadIds: string[];
}

export interface CommitEntry {
  sha: string;
  shortSha: string;
  title: string;
  body: string;
  author: string;
  coAuthor?: string;
  dateGroup: string;
  dateShort: string;
  checksSummary?: { passed: number; total: number; status: "pass" | "fail" };
  files: string[];
}

export type CheckConclusion = "success" | "failure" | "neutral" | "running";

export interface CheckAnnotation {
  path: string;
  line: number;
  level: "failure" | "warning" | "notice";
  title: string;
  message: string;
}

export interface CheckRun {
  id: string;
  suite: string;
  name: string;
  event: string;
  conclusion: CheckConclusion;
  required: boolean;
  duration: string;
  logs: string[];
  annotations: CheckAnnotation[];
}

export interface TimelineComment {
  id: string;
  author: string;
  role?: "Author" | "Collaborator" | "Bot";
  createdAt: string;
  body: string;
  mine: boolean;
  resolved: boolean;
  kind: "comment" | "review";
  threadId?: string;
  filePath?: string;
}

export interface ThreadReply {
  id: string;
  author: string;
  role?: "Author" | "Reviewer" | "Bot";
  createdAt: string;
  body: string;
}

export interface ReviewThread {
  id: string;
  path: string;
  line: number;
  side: "add" | "del" | "context";
  codeContext: string[];
  resolved: boolean;
  outdated?: boolean;
  replies: ThreadReply[];
}

export interface PrFixture {
  owner: string;
  repo: string;
  fullRepo: string;
  number: number;
  title: string;
  state: "open" | "draft" | "closed";
  author: string;
  openedAt: string;
  editedBy: string;
  editedAt: string;
  baseBranch: string;
  headBranch: string;
  additions: number;
  deletions: number;
  mergeable: boolean;
  mergeSubtitle: string;
  descriptionIntro: string;
  descriptionBullets: { text: string; sub?: string[] }[];
  participants: string[];
  files: ChangedFile[];
  commits: CommitEntry[];
  checks: CheckRun[];
  comments: TimelineComment[];
  threads: ReviewThread[];
}

export const PR_FIXTURE: PrFixture = {
  owner: "acme-ui",
  repo: "clinic-web",
  fullRepo: "acme-ui/clinic-web",
  number: 128,
  title: "feature/CBS-434-refactor-all-charts-from-recharts-to-apache-echart",
  state: "open",
  author: "sazin23",
  openedAt: "yesterday",
  editedBy: "blacksmith-sh[bot]",
  editedAt: "yesterday",
  baseBranch: "main",
  headBranch: "feature/CBS-434-refactor-all-charts-from-recharts-to-apache-echart",
  additions: 684,
  deletions: 158,
  mergeable: true,
  mergeSubtitle: "Some non-required checks are failing",
  descriptionIntro: "What this PR does (3 commits):",
  descriptionBullets: [
    {
      text: "Moves the Appointment Analytics charts to ECharts.",
      sub: [
        "The appointment trend bar chart and the outcomes donut now use ECharts on canvas, through a small shared EChart component.",
        "The charts load lazily and follow the light/dark theme.",
        "Animation is off for users who prefer reduced motion, and each chart has a screen-reader label.",
        "The Dashboard stays on Recharts.",
      ],
    },
    {
      text: "Fixes chart cards not shrinking on mobile. The ECharts canvas was holding its grid column at full width. A story test now checks that the cards shrink with their container.",
    },
    {
      text: "Switches the Branch Performance and Appointment Type Volume bars to the Progress component. Branch Performance bars now match the percentage shown next to them.",
    },
  ],
  participants: ["sazin23", "mira-chen", "blacksmith-sh[bot]"],
  files: [
    {
      path: "src/components/pages/AppointmentAnalyticsPage/EChart/EChart.tsx",
      dir: "src/components/pages/AppointmentAnalyticsPage/EChart",
      name: "EChart.tsx",
      status: "added",
      additions: 101,
      deletions: 0,
      language: "tsx",
      threadIds: ["thread-echart-resize"],
      hunks: [
        {
          header: "@@ -0,0 +1,101 @@",
          oldStart: 0,
          newStart: 1,
          lines: [
            { type: "add", newLine: 1, content: 'import { BarChart, PieChart } from "echarts/charts";' },
            { type: "add", newLine: 2, content: 'import { GridComponent, TooltipComponent } from "echarts/components";' },
            { type: "add", newLine: 3, content: "import {" },
            { type: "add", newLine: 4, content: "  init," },
            { type: "add", newLine: 5, content: "  use as registerEChartsParts," },
            { type: "add", newLine: 6, content: "  type EChartsOption," },
            { type: "add", newLine: 7, content: "  type EChartsType," },
            { type: "add", newLine: 8, content: '} from "echarts/core";' },
            { type: "add", newLine: 9, content: 'import { CanvasRenderer } from "echarts/renderers";' },
            { type: "add", newLine: 10, content: 'import { useEffect, useRef } from "react";' },
            { type: "add", newLine: 11, content: "" },
            { type: "add", newLine: 12, content: 'import { cn } from "@/lib/utils";' },
            { type: "add", newLine: 13, content: "" },
            { type: "add", newLine: 14, content: "// Register only what the Appointment Analytics charts use, so the" },
            { type: "add", newLine: 15, content: "// lazy-loaded page chunk doesn't pull in the full ECharts bundle." },
            { type: "add", newLine: 16, content: "registerEChartsParts([BarChart, PieChart, GridComponent, TooltipComponent, CanvasRenderer]);" },
            { type: "add", newLine: 17, content: "" },
            { type: "add", newLine: 18, content: "function prefersReducedMotion(): boolean {" },
            { type: "add", newLine: 19, content: "  return (" },
            { type: "add", newLine: 20, content: '    typeof window.matchMedia === "function" &&' },
            { type: "add", newLine: 21, content: '    window.matchMedia("(prefers-reduced-motion: reduce)").matches' },
            { type: "add", newLine: 22, content: "  );" },
            { type: "add", newLine: 23, content: "}" },
            { type: "add", newLine: 24, content: "" },
            { type: "add", newLine: 25, content: "export interface EChartProps {" },
            { type: "add", newLine: 26, content: "  option: EChartsOption;" },
            { type: "add", newLine: 27, content: "  ariaLabel: string;" },
            { type: "add", newLine: 28, content: "  className?: string;" },
            { type: "add", newLine: 29, content: "}" },
            { type: "add", newLine: 30, content: "" },
            { type: "add", newLine: 31, content: "export function EChart({ option, ariaLabel, className }: EChartProps) {" },
            { type: "add", newLine: 32, content: "  const hostRef = useRef<HTMLDivElement>(null);" },
            { type: "add", newLine: 33, content: "  const instanceRef = useRef<EChartsType | null>(null);" },
            { type: "add", newLine: 34, content: "" },
            { type: "add", newLine: 35, content: "  useEffect(() => {" },
            { type: "add", newLine: 36, content: "    const host = hostRef.current;" },
            { type: "add", newLine: 37, content: "    if (!host) return;" },
            { type: "add", newLine: 38, content: "    const chart = init(host, undefined, { renderer: \"canvas\" });" },
            { type: "add", newLine: 39, content: "    instanceRef.current = chart;" },
            { type: "add", newLine: 40, content: "    const observer = new ResizeObserver(() => {" },
            { type: "add", newLine: 41, content: "      chart.resize({ animation: { duration: 0 } });" },
            { type: "add", newLine: 42, content: "    });" },
            { type: "add", newLine: 43, content: "    observer.observe(host);" },
            { type: "add", newLine: 44, content: "    return () => {" },
            { type: "add", newLine: 45, content: "      observer.disconnect();" },
            { type: "add", newLine: 46, content: "      chart.dispose();" },
            { type: "add", newLine: 47, content: "      instanceRef.current = null;" },
            { type: "add", newLine: 48, content: "    };" },
            { type: "add", newLine: 49, content: "  }, []);" },
            { type: "add", newLine: 50, content: "" },
            { type: "add", newLine: 51, content: "  useEffect(() => {" },
            { type: "add", newLine: 52, content: "    const chart = instanceRef.current;" },
            { type: "add", newLine: 53, content: "    if (!chart) return;" },
            { type: "add", newLine: 54, content: "    chart.setOption(" },
            { type: "add", newLine: 55, content: "      { ...option, animation: !prefersReducedMotion() }," },
            { type: "add", newLine: 56, content: "      { notMerge: true }," },
            { type: "add", newLine: 57, content: "    );" },
            { type: "add", newLine: 58, content: "  }, [option]);" },
            { type: "add", newLine: 59, content: "" },
            { type: "add", newLine: 60, content: "  return (" },
            { type: "add", newLine: 61, content: '    <div className={cn("relative min-w-0 w-full overflow-hidden", className)}>' },
            { type: "add", newLine: 62, content: '      <div ref={hostRef} role="img" aria-label={ariaLabel} className="h-full w-full" />' },
            { type: "add", newLine: 63, content: "    </div>" },
            { type: "add", newLine: 64, content: "  );" },
            { type: "add", newLine: 65, content: "}" },
          ],
        },
      ],
    },
    {
      path: "src/components/pages/AppointmentAnalyticsPage/EChart/useResolvedCssColors.ts",
      dir: "src/components/pages/AppointmentAnalyticsPage/EChart",
      name: "useResolvedCssColors.ts",
      status: "added",
      additions: 64,
      deletions: 0,
      language: "ts",
      threadIds: ["thread-css-colors"],
      hunks: [
        {
          header: "@@ -0,0 +1,64 @@",
          oldStart: 0,
          newStart: 1,
          lines: [
            { type: "add", newLine: 1, content: 'import { useEffect, useState } from "react";' },
            { type: "add", newLine: 2, content: "" },
            { type: "add", newLine: 3, content: "export interface ChartPalette {" },
            { type: "add", newLine: 4, content: "  primary: string;" },
            { type: "add", newLine: 5, content: "  muted: string;" },
            { type: "add", newLine: 6, content: "  border: string;" },
            { type: "add", newLine: 7, content: "  completed: string;" },
            { type: "add", newLine: 8, content: "  cancelled: string;" },
            { type: "add", newLine: 9, content: "  noShow: string;" },
            { type: "add", newLine: 10, content: "}" },
            { type: "add", newLine: 11, content: "" },
            { type: "add", newLine: 12, content: "function readPalette(): ChartPalette {" },
            { type: "add", newLine: 13, content: "  const styles = getComputedStyle(document.documentElement);" },
            { type: "add", newLine: 14, content: '  const read = (v: string, fallback: string) => styles.getPropertyValue(v).trim() || fallback;' },
            { type: "add", newLine: 15, content: "  return {" },
            { type: "add", newLine: 16, content: '    primary: read("--chart-primary", "#0969da"),' },
            { type: "add", newLine: 17, content: '    muted: read("--text-muted", "#59636e"),' },
            { type: "add", newLine: 18, content: '    border: read("--border-subtle", "#d0d7de"),' },
            { type: "add", newLine: 19, content: '    completed: read("--status-success", "#1f883d"),' },
            { type: "add", newLine: 20, content: '    cancelled: read("--status-danger", "#cf222e"),' },
            { type: "add", newLine: 21, content: '    noShow: read("--status-warning", "#9a6700"),' },
            { type: "add", newLine: 22, content: "  };" },
            { type: "add", newLine: 23, content: "}" },
            { type: "add", newLine: 24, content: "" },
            { type: "add", newLine: 25, content: "export function useResolvedCssColors(): ChartPalette {" },
            { type: "add", newLine: 26, content: "  const [palette, setPalette] = useState<ChartPalette>(() => readPalette());" },
            { type: "add", newLine: 27, content: "  useEffect(() => {" },
            { type: "add", newLine: 28, content: "    const observer = new MutationObserver(() => setPalette(readPalette()));" },
            { type: "add", newLine: 29, content: "    observer.observe(document.documentElement, {" },
            { type: "add", newLine: 30, content: '      attributes: true, attributeFilter: ["class", "data-theme"],' },
            { type: "add", newLine: 31, content: "    });" },
            { type: "add", newLine: 32, content: "    return () => observer.disconnect();" },
            { type: "add", newLine: 33, content: "  }, []);" },
            { type: "add", newLine: 34, content: "  return palette;" },
            { type: "add", newLine: 35, content: "}" },
          ],
        },
      ],
    },
    {
      path: "src/components/pages/AppointmentAnalyticsPage/appointmentAnalyticsCharts.test.ts",
      dir: "src/components/pages/AppointmentAnalyticsPage",
      name: "appointmentAnalyticsCharts.test.ts",
      status: "added",
      additions: 112,
      deletions: 0,
      language: "ts",
      threadIds: [],
      hunks: [
        {
          header: "@@ -0,0 +1,46 @@",
          oldStart: 0,
          newStart: 1,
          lines: [
            { type: "add", newLine: 1, content: 'import { describe, expect, it } from "vitest";' },
            { type: "add", newLine: 2, content: 'import { buildOutcomesOption, buildTrendOption } from "./appointmentAnalyticsCharts";' },
            { type: "add", newLine: 3, content: "" },
            { type: "add", newLine: 4, content: "const PALETTE = {" },
            { type: "add", newLine: 5, content: '  primary: "#0969da", muted: "#59636e", border: "#d0d7de",' },
            { type: "add", newLine: 6, content: '  completed: "#1f883d", cancelled: "#cf222e", noShow: "#9a6700",' },
            { type: "add", newLine: 7, content: "};" },
            { type: "add", newLine: 8, content: "" },
            { type: "add", newLine: 9, content: 'describe("appointmentAnalyticsCharts", () => {' },
            { type: "add", newLine: 10, content: '  it("builds trend bar series with explicit axis labels", () => {' },
            { type: "add", newLine: 11, content: "    const opt = buildTrendOption([" },
            { type: "add", newLine: 12, content: '      { date: "Nov 18", total: 42 },' },
            { type: "add", newLine: 13, content: '      { date: "Nov 19", total: 58 },' },
            { type: "add", newLine: 14, content: "    ], PALETTE);" },
            { type: "add", newLine: 15, content: "    expect(opt.series).toHaveLength(1);" },
            { type: "add", newLine: 16, content: "  });" },
            { type: "add", newLine: 17, content: "" },
            { type: "add", newLine: 18, content: '  it("maps outcome slices to semantic colors", () => {' },
            { type: "add", newLine: 19, content: "    const opt = buildOutcomesOption({ completed: 81, cancelled: 12, noShow: 7 }, PALETTE);" },
            { type: "add", newLine: 20, content: "    expect(opt.tooltip).toBeDefined();" },
            { type: "add", newLine: 21, content: "  });" },
            { type: "add", newLine: 22, content: "});" },
          ],
        },
      ],
    },
    {
      path: "src/components/pages/AppointmentAnalyticsPage/appointmentAnalyticsCharts.ts",
      dir: "src/components/pages/AppointmentAnalyticsPage",
      name: "appointmentAnalyticsCharts.ts",
      status: "added",
      additions: 148,
      deletions: 0,
      language: "ts",
      threadIds: [],
      hunks: [
        {
          header: "@@ -0,0 +1,42 @@",
          oldStart: 0,
          newStart: 1,
          lines: [
            { type: "add", newLine: 1, content: 'import type { EChartsOption } from "echarts/core";' },
            { type: "add", newLine: 2, content: 'import type { ChartPalette } from "./EChart/useResolvedCssColors";' },
            { type: "add", newLine: 3, content: "" },
            { type: "add", newLine: 4, content: "export interface TrendPoint { date: string; total: number }" },
            { type: "add", newLine: 5, content: "export interface OutcomeTotals { completed: number; cancelled: number; noShow: number }" },
            { type: "add", newLine: 6, content: "" },
            { type: "add", newLine: 7, content: "export function buildTrendOption(points: TrendPoint[], palette: ChartPalette): EChartsOption {" },
            { type: "add", newLine: 8, content: "  return {" },
            { type: "add", newLine: 9, content: "    grid: { top: 16, right: 12, bottom: 28, left: 36 }," },
            { type: "add", newLine: 10, content: '    tooltip: { trigger: "axis" },' },
            { type: "add", newLine: 11, content: '    xAxis: { type: "category", data: points.map((p) => p.date) },' },
            { type: "add", newLine: 12, content: '    yAxis: { type: "value", splitLine: { lineStyle: { color: palette.border } } },' },
            { type: "add", newLine: 13, content: '    series: [{ type: "bar", data: points.map((p) => p.total), itemStyle: { color: palette.primary, borderRadius: [4, 4, 0, 0] } }],' },
            { type: "add", newLine: 14, content: "  };" },
            { type: "add", newLine: 15, content: "}" },
            { type: "add", newLine: 16, content: "" },
            { type: "add", newLine: 17, content: "export function buildOutcomesOption(totals: OutcomeTotals, palette: ChartPalette): EChartsOption {" },
            { type: "add", newLine: 18, content: "  return {" },
            { type: "add", newLine: 19, content: '    tooltip: { trigger: "item" },' },
            { type: "add", newLine: 20, content: "    series: [{" },
            { type: "add", newLine: 21, content: '      type: "pie", radius: ["56%", "80%"],' },
            { type: "add", newLine: 22, content: "      data: [" },
            { type: "add", newLine: 23, content: '        { name: "Completed", value: totals.completed, itemStyle: { color: palette.completed } },' },
            { type: "add", newLine: 24, content: '        { name: "Cancelled", value: totals.cancelled, itemStyle: { color: palette.cancelled } },' },
            { type: "add", newLine: 25, content: '        { name: "No-show", value: totals.noShow, itemStyle: { color: palette.noShow } },' },
            { type: "add", newLine: 26, content: "      ]," },
            { type: "add", newLine: 27, content: "    }]," },
            { type: "add", newLine: 28, content: "  };" },
            { type: "add", newLine: 29, content: "}" },
          ],
        },
      ],
    },
    {
      path: "src/components/pages/AppointmentAnalyticsPage/AppointmentAnalyticsPage.stories.tsx",
      dir: "src/components/pages/AppointmentAnalyticsPage",
      name: "AppointmentAnalyticsPage.stories.tsx",
      status: "modified",
      additions: 49,
      deletions: 8,
      language: "tsx",
      threadIds: [],
      hunks: [
        {
          header: "@@ -12,11 +12,34 @@ export const Default: Story = {",
          oldStart: 12,
          newStart: 12,
          lines: [
            { type: "context", oldLine: 12, newLine: 12, content: "export const Default: Story = {" },
            { type: "context", oldLine: 13, newLine: 13, content: "  args: { range: \"30d\" }," },
            { type: "context", oldLine: 14, newLine: 14, content: "};" },
            { type: "del", oldLine: 15, content: "// TODO: add responsive mobile check once chart wrapper is refactored" },
            { type: "add", newLine: 15, content: "" },
            { type: "add", newLine: 16, content: "export const NarrowMobileCards: Story = {" },
            { type: "add", newLine: 17, content: '  parameters: { viewport: { defaultViewport: "mobile1" } },' },
            { type: "add", newLine: 18, content: "  play: async ({ canvasElement }) => {" },
            { type: "add", newLine: 19, content: '    const card = canvasElement.querySelector<HTMLElement>("[data-chart-card]");' },
            { type: "add", newLine: 20, content: "    if (!card) throw new Error(\"Expected chart card\");" },
            { type: "add", newLine: 21, content: "    expect(card.getBoundingClientRect().width).toBeLessThanOrEqual(375);" },
            { type: "add", newLine: 22, content: "  }," },
            { type: "add", newLine: 23, content: "};" },
          ],
        },
      ],
    },
    {
      path: "src/components/pages/AppointmentAnalyticsPage/AppointmentAnalyticsPage.tsx",
      dir: "src/components/pages/AppointmentAnalyticsPage",
      name: "AppointmentAnalyticsPage.tsx",
      status: "modified",
      additions: 124,
      deletions: 136,
      language: "tsx",
      threadIds: ["thread-progress-pct"],
      hunks: [
        {
          header: "@@ -1,18 +1,14 @@",
          oldStart: 1,
          newStart: 1,
          lines: [
            { type: "del", oldLine: 1, content: 'import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";' },
            { type: "add", newLine: 1, content: 'import { lazy, Suspense, useMemo } from "react";' },
            { type: "add", newLine: 2, content: 'import { Progress } from "@/components/atoms/Progress";' },
            { type: "add", newLine: 3, content: 'import { buildOutcomesOption, buildTrendOption } from "./appointmentAnalyticsCharts";' },
            { type: "add", newLine: 4, content: 'import { useResolvedCssColors } from "./EChart/useResolvedCssColors";' },
            { type: "context", oldLine: 2, newLine: 5, content: 'import { useAppointmentAnalytics } from "@/hooks/useAppointmentAnalytics";' },
            { type: "add", newLine: 6, content: "" },
            { type: "add", newLine: 7, content: 'const EChart = lazy(() => import("./EChart/EChart").then((m) => ({ default: m.EChart })));' },
          ],
        },
        {
          header: "@@ -64,21 +60,19 @@ export function AppointmentAnalyticsPage() {",
          oldStart: 64,
          newStart: 60,
          lines: [
            { type: "context", oldLine: 64, newLine: 60, content: "  return (" },
            { type: "del", oldLine: 65, content: '    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">' },
            { type: "add", newLine: 61, content: '    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 [&>*]:min-w-0">' },
            { type: "context", oldLine: 66, newLine: 62, content: '      <section data-chart-card className="rounded-lg border p-4">' },
            { type: "del", oldLine: 67, content: '        <ResponsiveContainer width="100%" height={260}>' },
            { type: "del", oldLine: 68, content: "          <BarChart data={data.trend}>" },
            { type: "del", oldLine: 69, content: '            <XAxis dataKey="date" />' },
            { type: "del", oldLine: 70, content: "            <YAxis />" },
            { type: "del", oldLine: 71, content: "            <Tooltip />" },
            { type: "del", oldLine: 72, content: '            <Bar dataKey="total" fill="#0969da" />' },
            { type: "del", oldLine: 73, content: "          </BarChart>" },
            { type: "del", oldLine: 74, content: "        </ResponsiveContainer>" },
            { type: "add", newLine: 63, content: '        <Suspense fallback={<div className="h-[260px] animate-pulse rounded bg-muted" />}>' },
            { type: "add", newLine: 64, content: '          <EChart option={trendOption} ariaLabel="Appointment trend bar chart" className="h-[260px]" />' },
            { type: "add", newLine: 65, content: "        </Suspense>" },
            { type: "context", oldLine: 75, newLine: 66, content: "      </section>" },
            { type: "context", oldLine: 76, newLine: 67, content: "      {/* Branch Performance breakdown */}" },
            { type: "del", oldLine: 77, content: '      <div className="h-2 rounded bg-blue-600" style={{ width: `${row.relativeWidth}%` }} />' },
            { type: "add", newLine: 68, content: '      <Progress value={row.completionPct} max={100} aria-label={`${row.branch} completion`} />' },
          ],
        },
      ],
    },
    {
      path: "package.json",
      dir: "",
      name: "package.json",
      status: "modified",
      additions: 1,
      deletions: 0,
      language: "json",
      threadIds: [],
      hunks: [
        {
          header: "@@ -22,6 +22,7 @@",
          oldStart: 22,
          newStart: 22,
          lines: [
            { type: "context", oldLine: 22, newLine: 22, content: '  "dependencies": {' },
            { type: "context", oldLine: 23, newLine: 23, content: '    "clsx": "^2.1.1",' },
            { type: "add", newLine: 24, content: '    "echarts": "^5.6.0",' },
            { type: "context", oldLine: 24, newLine: 25, content: '    "react": "^19.0.0",' },
            { type: "context", oldLine: 25, newLine: 26, content: '    "recharts": "^2.15.0"' },
            { type: "context", oldLine: 26, newLine: 27, content: "  }," },
          ],
        },
      ],
    },
    {
      path: "pnpm-lock.yaml",
      dir: "",
      name: "pnpm-lock.yaml",
      status: "modified",
      additions: 85,
      deletions: 14,
      language: "yaml",
      threadIds: [],
      hunks: [
        {
          header: "@@ -48,6 +48,14 @@ importers:",
          oldStart: 48,
          newStart: 48,
          lines: [
            { type: "context", oldLine: 48, newLine: 48, content: "      clsx:" },
            { type: "context", oldLine: 49, newLine: 49, content: "        specifier: ^2.1.1" },
            { type: "context", oldLine: 50, newLine: 50, content: "        version: 2.1.1" },
            { type: "add", newLine: 51, content: "      echarts:" },
            { type: "add", newLine: 52, content: "        specifier: ^5.6.0" },
            { type: "add", newLine: 53, content: "        version: 5.6.0" },
            { type: "add", newLine: 54, content: "      zrender:" },
            { type: "add", newLine: 55, content: "        specifier: 5.6.1" },
            { type: "add", newLine: 56, content: "        version: 5.6.1" },
          ],
        },
      ],
    },
  ],
  commits: [
    {
      sha: "ee41fae9d12c70f4a3c8591c6e45e12b870c2a11",
      shortSha: "ee41fae",
      title: "Switch Appointment Analytics charts from Recharts to ECharts",
      body: "Adds a lazy-loaded EChart canvas wrapper registering only BarChart, PieChart, GridComponent, TooltipComponent and CanvasRenderer.",
      author: "sazin23",
      coAuthor: "claude",
      dateGroup: "Commits on Nov 21, 2026",
      dateShort: "Nov 21",
      files: [
        "src/components/pages/AppointmentAnalyticsPage/EChart/EChart.tsx",
        "src/components/pages/AppointmentAnalyticsPage/EChart/useResolvedCssColors.ts",
        "src/components/pages/AppointmentAnalyticsPage/appointmentAnalyticsCharts.ts",
        "src/components/pages/AppointmentAnalyticsPage/appointmentAnalyticsCharts.test.ts",
        "package.json",
        "pnpm-lock.yaml",
      ],
    },
    {
      sha: "32aa1c840b1f8b92a1e4702f94c0512d661a9e04",
      shortSha: "32aa1c8",
      title: "Let Appointment Analytics chart cards shrink on narrow screens",
      body: "Adds min-w-0 on grid children and ResizeObserver sync in EChart, plus a Storybook viewport play test.",
      author: "sazin23",
      coAuthor: "claude",
      dateGroup: "Commits on Nov 21, 2026",
      dateShort: "Nov 21",
      files: [
        "src/components/pages/AppointmentAnalyticsPage/EChart/EChart.tsx",
        "src/components/pages/AppointmentAnalyticsPage/AppointmentAnalyticsPage.tsx",
        "src/components/pages/AppointmentAnalyticsPage/AppointmentAnalyticsPage.stories.tsx",
      ],
    },
    {
      sha: "8910bc8f3c55e11740da2b81f294d4c3e80a17d9",
      shortSha: "8910bc8",
      title: "Use the Progress atom for Appointment Analytics breakdown bars",
      body: "Replaces hand-rolled width bars in Branch Performance and Appointment Type Volume with the shared Progress atom.",
      author: "sazin23",
      coAuthor: "claude",
      dateGroup: "Commits on Nov 22, 2026",
      dateShort: "Nov 22",
      checksSummary: { passed: 3, total: 10, status: "fail" },
      files: [
        "src/components/pages/AppointmentAnalyticsPage/AppointmentAnalyticsPage.tsx",
      ],
    },
  ],
  checks: [
    {
      id: "cf-pages-preview",
      suite: "Cloudflare Workers and Pages",
      name: "Cloudflare Pages — Preview Deployment",
      event: "on: pull_request",
      conclusion: "success",
      required: true,
      duration: "38s",
      logs: [
        "09:12:04  Cloning acme-ui/clinic-web @ 8910bc8",
        "09:12:18  pnpm build -> dist/ built in 9.4s (EChart chunk: 142 kB gzip)",
        "09:12:42  Deployed preview to https://pr-128.clinic-web.pages.dev",
      ],
      annotations: [],
    },
    {
      id: "blacksmith-verify",
      suite: "blacksmith.sh",
      name: "Prove it works · Smoke Verification",
      event: "on: pull_request",
      conclusion: "success",
      required: false,
      duration: "1m 12s",
      logs: [
        "09:13:01  Launching headless browser against preview URL",
        "09:13:29  Verified AppointmentAnalyticsPage renders 2 ECharts canvases",
        "09:13:48  Verified mobile card width <= 375px with zero horizontal overflow",
        "09:14:13  All 4 verification assertions passed.",
      ],
      annotations: [],
    },
    {
      id: "storybook-visual-diff",
      suite: "Storybook visual diff",
      name: "Visual snapshot comparison",
      event: "on: pull_request",
      conclusion: "failure",
      required: false,
      duration: "1m 44s",
      logs: [
        "09:12:10  Comparing 62 stories against base branch main",
        "09:13:41  DIFF AppointmentAnalyticsPage / Default (14.2% pixel delta — canvas anti-aliasing)",
        "09:13:49  DIFF AppointmentAnalyticsPage / NarrowMobileCards (new story baseline missing)",
        "09:13:54  Process completed with exit code 1.",
      ],
      annotations: [
        {
          path: "src/components/pages/AppointmentAnalyticsPage/AppointmentAnalyticsPage.stories.tsx",
          line: 16,
          level: "failure",
          title: "Missing visual baseline for NarrowMobileCards",
          message: "Approve the new snapshot in Storybook visual diff before merging.",
        },
      ],
    },
    {
      id: "storybook-build",
      suite: "Storybook",
      name: "Build Storybook bundle",
      event: "on: pull_request",
      conclusion: "success",
      required: true,
      duration: "54s",
      logs: [
        "09:12:08  vite build --storybook",
        "09:13:02  Storybook built cleanly in 54.1s",
      ],
      annotations: [],
    },
    {
      id: "storybook-a11y",
      suite: "Storybook",
      name: "Storybook a11y checks",
      event: "on: pull_request",
      conclusion: "failure",
      required: false,
      duration: "41s",
      logs: [
        "09:13:05  Running axe-core across 62 stories",
        "09:13:44  FAIL AppointmentAnalyticsPage / Default: canvas container needs aria-describedby summary",
        "09:13:46  1 serious violation found.",
      ],
      annotations: [
        {
          path: "src/components/pages/AppointmentAnalyticsPage/EChart/EChart.tsx",
          line: 62,
          level: "warning",
          title: "Add accessible summary description for complex canvas chart",
          message: 'Consider pairing role="img" with an sr-only data table or aria-describedby summary.',
        },
      ],
    },
    {
      id: "storybook-play",
      suite: "Storybook",
      name: "Storybook interaction tests",
      event: "on: pull_request",
      conclusion: "failure",
      required: false,
      duration: "49s",
      logs: [
        "09:13:07  Executing play() functions with @storybook/test-runner",
        "09:13:52  FAIL NarrowMobileCards: ResizeObserver callback raced initial paint",
      ],
      annotations: [
        {
          path: "src/components/pages/AppointmentAnalyticsPage/EChart/EChart.tsx",
          line: 40,
          level: "failure",
          title: "ResizeObserver race in headless test runner",
          message: "Debounce or guard chart.resize() when host.clientWidth === 0.",
        },
      ],
    },
    {
      id: "storybook-chromatic",
      suite: "Storybook",
      name: "Publish Storybook preview",
      event: "on: pull_request",
      conclusion: "neutral",
      required: false,
      duration: "2s",
      logs: ["09:13:54  Skipped because interaction tests failed."],
      annotations: [],
    },
    {
      id: "ci-typecheck",
      suite: "CI",
      name: "Typecheck & Lint",
      event: "on: pull_request",
      conclusion: "failure",
      required: false,
      duration: "27s",
      logs: [
        "09:12:12  pnpm typecheck -> 0 errors",
        "09:12:35  pnpm lint -> 1 warning promoted to error in useResolvedCssColors.ts",
      ],
      annotations: [
        {
          path: "src/components/pages/AppointmentAnalyticsPage/EChart/useResolvedCssColors.ts",
          line: 13,
          level: "failure",
          title: "SSR guard missing around document.documentElement",
          message: "Guard getComputedStyle(document.documentElement) when typeof document === 'undefined'.",
        },
      ],
    },
    {
      id: "ci-unit",
      suite: "CI",
      name: "Unit tests (Vitest)",
      event: "on: pull_request",
      conclusion: "failure",
      required: false,
      duration: "33s",
      logs: [
        "09:12:15  vitest run",
        "09:12:41  ✓ appointmentAnalyticsCharts.test.ts (2 tests)",
        "09:12:47  ✗ AppointmentAnalyticsPage.test.tsx > renders branch performance progress",
        "09:12:48  Expected aria-valuenow=84, received 0.84",
      ],
      annotations: [
        {
          path: "src/components/pages/AppointmentAnalyticsPage/AppointmentAnalyticsPage.tsx",
          line: 68,
          level: "failure",
          title: "Progress value expects 0-100 scale",
          message: "row.completionPct is 0.84 in mock fixture; multiply by 100 or normalize.",
        },
      ],
    },
    {
      id: "fallow-report",
      suite: "Fallow report",
      name: "Unused exports & bundle budget",
      event: "on: pull_request",
      conclusion: "failure",
      required: false,
      duration: "19s",
      logs: [
        "09:12:20  Analyzing bundle and unused dependencies",
        "09:12:39  WARNING: both recharts and echarts are present in package.json (+142 kB lazy chunk)",
      ],
      annotations: [
        {
          path: "package.json",
          line: 24,
          level: "warning",
          title: "Dual charting dependencies detected",
          message: "Documented as intentional while Dashboard stays on Recharts.",
        },
      ],
    },
  ],
  comments: [
    {
      id: "c-1",
      author: "mira-chen",
      role: "Collaborator",
      createdAt: "4 hours ago",
      body: "Love the tree-shaken ECharts registration! Left two quick inline comments on `EChart.tsx` and `useResolvedCssColors.ts` regarding zero-width resize guards and SSR safety.",
      mine: false,
      resolved: false,
      kind: "review",
      threadId: "thread-echart-resize",
      filePath: "src/components/pages/AppointmentAnalyticsPage/EChart/EChart.tsx",
    },
    {
      id: "c-2",
      author: "sazin23",
      role: "Author",
      createdAt: "2 hours ago",
      body: "Good catch on the `Progress` bar percentage scale — I'll normalize `completionPct` in the next push and add the SSR fallback in `useResolvedCssColors.ts`.",
      mine: true,
      resolved: true,
      kind: "comment",
    },
    {
      id: "c-3",
      author: "blacksmith-sh[bot]",
      role: "Bot",
      createdAt: "yesterday",
      body: "Summary updated after commit `8910bc8`. Preview deployment is live and verified against mobile viewport constraints.",
      mine: false,
      resolved: true,
      kind: "comment",
    },
  ],
  threads: [
    {
      id: "thread-echart-resize",
      path: "src/components/pages/AppointmentAnalyticsPage/EChart/EChart.tsx",
      line: 40,
      side: "add",
      codeContext: [
        "38  const chart = init(host, undefined, { renderer: \"canvas\" });",
        "39  instanceRef.current = chart;",
        "40  const observer = new ResizeObserver(() => {",
        "41    chart.resize({ animation: { duration: 0 } });",
        "42  });",
      ],
      resolved: false,
      replies: [
        {
          id: "tr-1",
          author: "mira-chen",
          role: "Reviewer",
          createdAt: "4 hours ago",
          body: "Should we skip `chart.resize()` when `host.clientWidth === 0`? When this pane is hidden behind a tab or folded on narrow screens, ECharts logs a warning if resized to 0×0.",
        },
        {
          id: "tr-2",
          author: "sazin23",
          role: "Author",
          createdAt: "2 hours ago",
          body: "Yes! Checking `if (host.clientWidth > 0 && host.clientHeight > 0)` before calling `chart.resize()` also fixes the Storybook interaction test flake.",
        },
      ],
    },
    {
      id: "thread-css-colors",
      path: "src/components/pages/AppointmentAnalyticsPage/EChart/useResolvedCssColors.ts",
      line: 13,
      side: "add",
      codeContext: [
        "12  function readPalette(): ChartPalette {",
        "13    const styles = getComputedStyle(document.documentElement);",
        "14    const read = (v: string, fallback: string) => styles.getPropertyValue(v).trim() || fallback;",
      ],
      resolved: false,
      replies: [
        {
          id: "tr-3",
          author: "mira-chen",
          role: "Reviewer",
          createdAt: "4 hours ago",
          body: "Can we guard `typeof document === \"undefined\"` here so SSR or node test environments return the fallback hex palette safely?",
        },
      ],
    },
    {
      id: "thread-progress-pct",
      path: "src/components/pages/AppointmentAnalyticsPage/AppointmentAnalyticsPage.tsx",
      line: 68,
      side: "add",
      codeContext: [
        "67  {/* Branch Performance breakdown */}",
        "68  <Progress value={row.completionPct} max={100} aria-label={`${row.branch} completion`} />",
      ],
      resolved: true,
      replies: [
        {
          id: "tr-4",
          author: "mira-chen",
          role: "Reviewer",
          createdAt: "5 hours ago",
          body: "Nice cleanup switching to the shared `Progress` atom. Double-check whether `row.completionPct` is already `0–100` or `0–1` in the API response.",
        },
        {
          id: "tr-5",
          author: "sazin23",
          role: "Author",
          createdAt: "3 hours ago",
          body: "Good eye — the API returns `0–100` in prod, only the old unit test mock passed `0.84`. Updating the mock next.",
        },
      ],
    },
  ],
};

/** Which pull request a pane is about. */
export interface PrContext {
  repo: string;
  number: number;
}

export const DEFAULT_PR: PrContext = {
  repo: PR_FIXTURE.fullRepo,
  number: PR_FIXTURE.number,
};

export function findFileByPath(path: string): ChangedFile | undefined {
  return PR_FIXTURE.files.find((f) => f.path === path);
}

export function findThreadById(threadId: string): ReviewThread | undefined {
  return PR_FIXTURE.threads.find((t) => t.id === threadId);
}
