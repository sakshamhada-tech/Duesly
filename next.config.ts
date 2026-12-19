import type { NextConfig } from "next";
import { SECURITY_HEADERS } from "./src/lib/securityHeaders";


const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    // Subresource Integrity: every script tag gets an integrity hash, so a tampered file won't run.
    sri: { algorithm: "sha384" },
  },
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      {
        // The service worker must always be re-fetched so updates reach users (per the Next.js PWA guide).
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
  /* config options here */
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
