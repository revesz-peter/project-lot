import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  transpilePackages: ["@workspace/ui"],
  devIndicators: false,
  redirects: async () => [
    {
      source: "/:deal(elado|kiado)-lakas",
      destination: "/:deal-lakas/budapest",
      permanent: true,
    },
  ],
}

export default nextConfig
