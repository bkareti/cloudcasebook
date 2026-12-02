import type { NextConfig } from "next";

// Same rule as src/lib/site.ts: index Vercel production only, unless ALLOW_INDEXING says otherwise.
const allowIndexing = process.env.ALLOW_INDEXING ? process.env.ALLOW_INDEXING === "true" : process.env.VERCEL_ENV === "production";
const noindex = { key: "X-Robots-Tag", value: "noindex, nofollow" };

const securityHeaders = [
  ...(allowIndexing ? [] : [noindex]),
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The Postgres driver is a Node-only dependency of the Prisma adapter.
  serverExternalPackages: ["pg"],
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // The admin area and APIs are never indexed, even when the public site is.
      { source: "/admin/:path*", headers: [noindex] },
      { source: "/api/:path*", headers: [noindex] },
    ];
  },
};

export default nextConfig;
