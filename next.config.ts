import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the workspace root so a stray lockfile in the home dir doesn't get
  // picked as root (Turbopack root inference warning).
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
