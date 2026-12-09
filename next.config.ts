import type { NextConfig } from "next";

// FamJam is fully signed-in and per-family, so every page is rendered on
// request. Cache Components (the static-shell model) is left off on purpose:
// it adds little here and complicates session reads.
const nextConfig: NextConfig = {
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
