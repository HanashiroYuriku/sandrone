import type { MetadataRoute } from "next";

/**
 * robots.txt: keep crawlers out of the whole app (it sits behind a sign-in anyway). Works in
 * every build mode; in a static export it becomes out/robots.txt. Delete this file and the
 * `robots` metadata in layout.tsx for a public site.
 */
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
