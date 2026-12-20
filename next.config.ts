import type { NextConfig } from "next";

// NEXT_PUBLIC_API_URL (inlined at build time) picks the API; without it the app uses the
// production API at https://taskler-api.vercel.app/api (see src/lib/api-client.ts).
export default function config(): NextConfig {
  return {
    // A self-contained server (.next/standalone/server.js) with only the files it needs,
    // which is what runs on the cPanel host — see deploy/namecheap/README.md. Not on
    // Vercel (which sets VERCEL=1 when building): its own build step packages the app, and
    // the standalone step then fails looking for files Vercel's step doesn't leave.
    output: process.env.VERCEL ? undefined : "standalone",
    // Images are plain <img> tags; Next's optimizer would need the native "sharp" library,
    // which the shared host can't run when it's built on another OS. Keep it off.
    images: { unoptimized: true },
  };
}
