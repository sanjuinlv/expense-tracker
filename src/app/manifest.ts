import type { MetadataRoute } from "next";

// Web app manifest: lets the app be installed to a phone's home screen
// (Android: Chrome ⋮ → Install app; iPhone: Safari Share → Add to Home Screen).
// Served at /manifest.webmanifest, which src/proxy.ts leaves public so the
// browser can read it before sign-in.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Expense Tracker",
    short_name: "Expenses",
    description: "Personal expense tracker: log spending and see where your money goes.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f8fafc", // slate-50, the page background
    theme_color: "#4f46e5", // indigo-600, same as viewport.themeColor
    categories: ["finance", "productivity"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // The symbol sits inside the central safe zone, so the same art works as a maskable icon.
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      {
        name: "Add expense",
        short_name: "Add",
        url: "/expenses/new",
        icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Insights",
        url: "/insights",
        icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
