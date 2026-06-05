import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'export',       // Required for Electron — enables static HTML export
  images: {
    unoptimized: true,    // Required — next/image doesn't work with static export
  },
};

export default nextConfig;
