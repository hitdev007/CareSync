import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Static demo (GitHub Pages): install the mock API before first render so
// /api/* calls are answered with sample data. No-op in the full-stack build.
async function init() {
  if (import.meta.env.VITE_STATIC_DEMO === "true") {
    const { installMockApi } = await import("./lib/mockApi");
    installMockApi();
  }
  createRoot(document.getElementById("root")!).render(<App />);
}

init();
