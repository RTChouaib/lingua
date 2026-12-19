import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Lingua — Turn articles into German lessons", template: "%s · Lingua" },
  description: "Read authentic German articles, practise the vocabulary and expressions that matter, and learn to use them naturally.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-paper text-ink">{children}
        <Analytics />
      </body>
    </html>
  );
}
