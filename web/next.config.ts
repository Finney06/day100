import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // The link-preview images read their fonts and backdrop from disk at request time.
  outputFileTracingIncludes: {
    "/api/og/*": ["./assets/**/*"],
  },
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
