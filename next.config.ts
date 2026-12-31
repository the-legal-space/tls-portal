import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The dev badge covers the phone menu. Errors still show.
  devIndicators: false,
  // Room for 4 MB of files and an 8 MB voice note, plus the form itself.
  // Vercel stops anything over 4.5 MB, so with Supabase the browser must upload
  // files and voice notes straight to private storage instead.
  experimental: { serverActions: { bodySizeLimit: "12.2mb" } },
  cacheComponents: true,
  partialPrefetching: true,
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
