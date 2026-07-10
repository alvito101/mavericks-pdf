import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* silence turbopack webpack warning in Next 16 */
  turbopack: {},
  
  /* webpack config fallbacks for client-side PDF tools */
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        canvas: false,
        fs: false,
        path: false,
      };
    }
    return config;
  },
};

export default nextConfig;
