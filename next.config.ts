import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  images: {
    unoptimized: true,
  },
  async rewrites() {
    // On Vercel Services (and vercel dev), top-level vercel.json routes /api/* and /uploads/* directly to backend.
    if (process.env.VERCEL) {
      return [];
    }
    const localBackendOrigin =
      process.env.BACKEND_INTERNAL_URL || "http://127.0.0.1:5000";
    return [
      {
        source: "/api/v1/:path*",
        destination: `${localBackendOrigin}/api/v1/:path*`,
      },
      {
        source: "/uploads/:path*",
        destination: `${localBackendOrigin}/uploads/:path*`,
      },
    ];
  },
};

export default nextConfig;
