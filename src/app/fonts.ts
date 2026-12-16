import localFont from "next/font/local";

/**
 * Self-hosted, so a page render never waits on a third-party font host and the
 * build cannot fail because Google was slow. Both files are the latin subset.
 */
export const sans = localFont({
  src: [{ path: "./fonts/Inter-variable.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-sans",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

export const display = localFont({
  src: [
    { path: "./fonts/InstrumentSerif-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/InstrumentSerif-italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-display",
  display: "swap",
  fallback: ["Georgia", "serif"],
});
