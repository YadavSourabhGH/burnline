import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Burnline: see what your LLM stack should cost",
  description:
    "Describe your LLM workload in plain English and get a month-by-month breakdown of what you are overpaying, which cheaper models would hold up, and the savings you are leaving on the table.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
