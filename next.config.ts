import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // msedge-tts opens a WebSocket from Node; keep it out of the bundle.
  serverExternalPackages: ["msedge-tts", "unpdf"],
};

export default nextConfig;
