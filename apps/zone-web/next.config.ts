import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "yt3.googleusercontent.com", pathname: "/**" },
    ],
  },
  // an artist's brand pictures are sent to a server action one at a time, made small in the browser first
  experimental: {
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  // Don't fail build on ESLint errors (common for example projects)
  eslint: {
    ignoreDuringBuilds: true,
  },
  // Don't fail build on TypeScript errors during build
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
