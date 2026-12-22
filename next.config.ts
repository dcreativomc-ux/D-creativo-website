import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  allowedDevOrigins: [
    "192.168.68.104",
    "192.168.68.107",
    "192.168.1.133",
    "sensitive-photographer-edges-arc.trycloudflare.com",
  ],
};

export default nextConfig;
