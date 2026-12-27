import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

// /login and /signup stay crawlable so that their noindex tag can be read.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/app$", "/app/", "/admin"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
