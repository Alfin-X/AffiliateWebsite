import type { NextConfig } from "next";
import { toRemotePatterns } from "./src/config/image-hosts";

const nextConfig: NextConfig = {
  images: {
    // Daftar domain diatur di src/config/image-hosts.ts
    remotePatterns: toRemotePatterns(),
  },
  experimental: {
    serverActions: {
      // File Excel untuk Import Produk (batas Vercel 4,5 MB per request)
      bodySizeLimit: '4mb',
    },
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
