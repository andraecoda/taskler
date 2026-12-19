import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

export default function config(phase: string): NextConfig {
  // NEXT_PUBLIC_API_URL is inlined at build time, and the code falls back to
  // localhost:3000 when it's missing — fail the build instead of shipping that.
  if (phase === PHASE_PRODUCTION_BUILD && !process.env.NEXT_PUBLIC_API_URL) {
    throw new Error("NEXT_PUBLIC_API_URL must be set for production builds.");
  }

  return {
    // A self-contained server (.next/standalone/server.js) with only the files it needs,
    // which is what runs on the cPanel host — see deploy/namecheap/README.md.
    output: "standalone",
    // Images are plain <img> tags; Next's optimizer would need the native "sharp" library,
    // which the shared host can't run when it's built on another OS. Keep it off.
    images: { unoptimized: true },
  };
}
