import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the workspace root explicitly to avoid Next.js inferring it from a
  // lockfile that may exist higher up outside this repo.
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
