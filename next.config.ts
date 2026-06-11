import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Seller photos / generated banners are base64 — allow larger action bodies.
    serverActions: { bodySizeLimit: "8mb" },
  },
};

export default nextConfig;
