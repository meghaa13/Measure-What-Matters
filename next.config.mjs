import { redirects } from "./config/redirects.mjs";

// Security headers for every page and API response. They live here (not only in
// netlify.toml) because Netlify applies netlify.toml headers to static files,
// but pages rendered by Next.js only get what Next.js itself sends.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

// Proxy PostHog through our own domain so ad blockers don't drop events.
// Follows the region in NEXT_PUBLIC_POSTHOG_HOST: us.i.posthog.com or eu.i.posthog.com
const posthogApiHost = new URL(process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com").hostname;
const posthogAssetHost = posthogApiHost.replace(".i.posthog.com", "-assets.i.posthog.com");

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Don't advertise the framework in an "x-powered-by" header.
  poweredByHeader: false,
  // Every redirect is listed in config/redirects.mjs.
  async redirects() {
    return redirects;
  },
  async rewrites() {
    return [
      { source: "/ingest/static/:path*", destination: `https://${posthogAssetHost}/static/:path*` },
      { source: "/ingest/array/:path*", destination: `https://${posthogAssetHost}/array/:path*` },
      { source: "/ingest/:path*", destination: `https://${posthogApiHost}/:path*` },
    ];
  },
  // Required to support PostHog trailing-slash API requests.
  skipTrailingSlashRedirect: true,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }, { key: "X-Robots-Tag", value: "noindex" }] },
    ];
  },
};

export default nextConfig;
