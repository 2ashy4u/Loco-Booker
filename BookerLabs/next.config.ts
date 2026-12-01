import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // WordPress permalinks all end in "/"; keep the same URLs.
  trailingSlash: true,
  poweredByHeader: false,
  async redirects() {
    return [
      // Catalog-only shop: no cart or checkout.
      { source: "/cart/", destination: "/product/", permanent: false },
      { source: "/checkout/:path*", destination: "/product/", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/wp-content/uploads/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/wp-content/:path((?!uploads/).*)",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
};

export default nextConfig;
