/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    // Server Actions are enabled by default in Next 14; keep body limit generous
    // for future file uploads (passport scans, ticket PDFs).
    serverActions: {
      bodySizeLimit: "5mb",
    },
    // Keep these out of the bundler — they run only in server actions.
    serverComponentsExternalPackages: ["@react-pdf/renderer", "nodemailer"],
  },
  images: {
    remotePatterns: [
      // Supabase Storage public assets (airline logos, tenant branding).
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
};

export default nextConfig;
