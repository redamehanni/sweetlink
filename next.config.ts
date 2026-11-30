import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseLocal =
  process.env.NODE_ENV !== "production" && Boolean(supabase && /^http:\/\/(127\.0\.0\.1|localhost):/.test(supabase));

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: {
      // Le seau accepte 5 Mo. La marge couvre l'enveloppe multipart.
      bodySizeLimit: "6mb",
    },
  },
  images: {
    remotePatterns: supabase ? [new URL("/storage/v1/object/public/business-media/**", supabase)] : [],
    // Supabase local écoute sur 127.0.0.1 : seul ce cas, hors production, lève le blocage des IP privées.
    dangerouslyAllowLocalIP: supabaseLocal,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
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
