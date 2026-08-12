import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  allowedDevOrigins: [process.env.CAPACITOR_DEV_ORIGIN || "localhost"],
};

export default nextConfig;