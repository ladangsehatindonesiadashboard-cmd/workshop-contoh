import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // CRM reads a session on every page. Leave Cache Components off so dates and
  // per-user data stay request-time instead of failing the prerender.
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
