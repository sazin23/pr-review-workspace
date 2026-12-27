/**
 * Margin: a place to review pull requests, built with Jali. Files, diffs, threads, checks and comments sit side by
 * side, and the threads and diffs follow the file you pick.
 */
import "./styles/app.css"; // First, so a pane's own styles come after the shared ones
import { createRoot } from "react-dom/client";
import { createMarginJali } from "./create-margin-jali";
import { App } from "./shell/app";

const root = document.getElementById("root");
if (!root) throw new Error("Margin needs an element with the id “root” (index.html).");
createRoot(root).render(<App jali={createMarginJali()} />);
