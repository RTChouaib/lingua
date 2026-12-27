import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: { default: "Lingua: German Reading Practice with Real Articles", template: "%s · Lingua" },
  description: SITE_DESCRIPTION,
  // Set GOOGLE_SITE_VERIFICATION in Vercel to verify the site in Search Console.
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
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
