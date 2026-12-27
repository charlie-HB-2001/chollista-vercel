import type { NextConfig } from "next";

// Las páginas son estáticas, así que no se puede usar un nonce por visita:
// por eso los scripts en línea de Next.js necesitan 'unsafe-inline'.
const isDev = process.env.NODE_ENV === "development";
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://m.media-amazon.com",
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  // Amazon recibe el dominio de origen, pero no la página concreta.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [
    { source: "/:path*", headers: securityHeaders },
    // Google lee el RSS para descubrir chollos, pero no lo enseña como resultado.
    { source: "/chollos/rss.xml", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
  ],
  redirects: async () => [
    // Las calculadoras tenían una sola página; ahora cada una tiene la suya.
    { source: "/calculadoras", destination: "/herramientas", permanent: true },
    // El RSS es para buscadores y lectores de noticias: quien lo abre en un navegador va a Chollos.
    // Solo los navegadores mandan esta cabecera al abrir una dirección. No es un control de acceso: lo que lleva ya es público.
    { source: "/chollos/rss.xml", has: [{ type: "header", key: "sec-fetch-dest", value: "document" }], destination: "/chollos", permanent: false },
  ],
  cacheComponents: true,
  partialPrefetching: true,
  experimental: { globalNotFound: true },
  images: {
    // Imágenes de producto autorizadas (API de Amazon / SiteStripe).
    remotePatterns: [{ protocol: "https", hostname: "m.media-amazon.com", pathname: "/images/**" }],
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
