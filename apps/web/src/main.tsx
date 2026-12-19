import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router-dom";

import { Providers } from "@/app/providers";
import { router } from "@/app/router";
import "@/styles/global.css";

// Recover cleanly once when an open tab hits a stale lazy chunk after a deploy.
const CHUNK_RELOAD_KEY = "fsociety-chunk-reload-attempted";
window.addEventListener("vite:preloadError", (event) => {
  try {
    if (window.sessionStorage.getItem(CHUNK_RELOAD_KEY) === "1") return;
    window.sessionStorage.setItem(CHUNK_RELOAD_KEY, "1");
    event.preventDefault();
    window.location.reload();
  } catch {
    // Allow default error handling if sessionStorage is unavailable.
  }
});

// Clear the one-shot reload guard once the app boots successfully.
try {
  window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
} catch {
  // Ignore storage restrictions.
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  </React.StrictMode>,
);
