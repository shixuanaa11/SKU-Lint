import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@skulint/core"],
  serverExternalPackages: ["sharp"],
  allowedDevOrigins: ["127.0.0.1"],
  devIndicators: false,
  // Type checks run separately in CI (`pnpm typecheck`), where the compiler can
  // use a full process. Keeping the build type-free lets restricted sandboxes
  // produce artifacts without spawning a second Node runtime.
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    optimizePackageImports: ["@phosphor-icons/react"],
  },
};

export default nextConfig;
