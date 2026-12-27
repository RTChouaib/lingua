import type { Metadata } from "next";

/** Canonical public origin. Deliberately not APP_URL, so previews never advertise themselves. */
export const SITE_URL = "https://lingua.by-rtc.com";
export const SITE_NAME = "Lingua";
export const SITE_DESCRIPTION =
  "Practise German reading from B1 to C2 with real articles. Lingua builds lessons with comprehension questions, expressions, writing feedback and review.";

/** Title, description, canonical and social tags for an indexable page. */
export function pageMetadata({ title, description, path, locale = "en_US" }: { title: string; description: string; path: string; locale?: string }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: SITE_NAME, title, description, url: path, locale, images: ["/opengraph-image"] },
    twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
  };
}
