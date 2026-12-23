import type { NextConfig } from "next";
import { LEGACY_RESUME_PATH, RESUME_PATHS } from "./src/lib/constants";

/**
 * Baseline security headers for a static professional website.
 *
 * Technical Design 22.3 permits these four now and defers a strict
 * Content-Security-Policy until it has been tested against the selected
 * production output. An untested CSP that breaks the application is worse
 * than no CSP.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
];

const nextConfig: NextConfig = {
  // Version 1 deliberately does not use `output: "export"`. Normal Next.js
  // production output on Vercel keeps image optimization, the Metadata API,
  // and future incremental capabilities available (Technical Design 4.3).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
  // The v1 and v2 résumé path, kept for links already on CVs and applications
  // (V3 plan 3.1, DEC-073). It redirects rather than serving a second copy of
  // the backend PDF, so each résumé has exactly one canonical file.
  async redirects() {
    return [{ source: LEGACY_RESUME_PATH, destination: RESUME_PATHS.backend, permanent: true }];
  },
};

export default nextConfig;
