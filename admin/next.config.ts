import type { NextConfig } from "next";
import path from "node:path";

// The admin is a signed-in, client-rendered app, so Cache Components (static shells) are not used here.
const nextConfig: NextConfig = {
  turbopack: {
    root: path.join(import.meta.dirname, ".."),
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
