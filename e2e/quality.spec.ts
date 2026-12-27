/** The standard's checks on every layout, in both themes: axe, and the sweep from 360 to 2200px. */
import { open } from "./app";
import { qualitySuite } from "./quality";

qualitySuite({
  storage: "margin",
  layouts: [
    { name: "Triage", open: (page) => open(page, "triage") },
    { name: "Deep Audit", open: (page) => open(page, "deep-audit") },
    { name: "Cross-File Compare", open: (page) => open(page, "compare") },
  ],
});
