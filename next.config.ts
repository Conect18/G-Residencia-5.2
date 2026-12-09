import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Esto soluciona el warning del package-lock.json
  outputFileTracingRoot: "/data/data/com.termux/files/home/g-residencia",
  
  // Esto soluciona los errores de "permission denied" de Android
  webpack: (config) => {
    config.watchOptions = {
      poll: 1000,
      aggregateTimeout: 300,
      ignored: ["**/node_modules", "/data/**", "/data/data/**", "/**"],
    };
    return config;
  },
  // Desactiva el indicador flotante que a veces causa el crash en Termux
  devIndicators: false, 
};

export default nextConfig;
