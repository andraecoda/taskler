import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

export default function config(phase: string): NextConfig {
  // NEXT_PUBLIC_API_URL is inlined at build time, and the code falls back to
  // localhost:3000 when it's missing — fail the build instead of shipping that.
  if (phase === PHASE_PRODUCTION_BUILD) {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) {
      throw new Error("NEXT_PUBLIC_API_URL must be set for production builds.");
    }
    if (process.env.VERCEL && /\/\/(localhost|127\.0\.0\.1)\b/.test(apiUrl)) {
      throw new Error(`NEXT_PUBLIC_API_URL points at ${apiUrl}, which Vercel can't reach.`);
    }
    // Without it the backend sees every login as coming from this server's IP.
    if (process.env.VERCEL && !process.env.PROXY_SHARED_SECRET) {
      throw new Error("PROXY_SHARED_SECRET must be set (same value as the backend's).");
    }
  }

  return {};
}
