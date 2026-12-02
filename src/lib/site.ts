/**
 * Public site settings, shared by metadata, robots.txt and the sitemap.
 *  - NEXT_PUBLIC_SITE_URL: canonical origin, for example https://cloudcasebook.com
 *    (falls back to Vercel's production URL, then localhost).
 *  - ALLOW_INDEXING: "true" or "false". Default: index only Vercel production deployments,
 *    so previews and local builds stay out of search engines.
 */
function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export const siteUrl = resolveSiteUrl();

export const allowIndexing = process.env.ALLOW_INDEXING ? process.env.ALLOW_INDEXING === "true" : process.env.VERCEL_ENV === "production";
