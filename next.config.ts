import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  basePath: "/racer-expense-flow-portal",
  assetPrefix: "/racer-expense-flow-portal",
  images: { unoptimized: true },
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: true },
};

export default nextConfig;
