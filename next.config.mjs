/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["@remotion/bundler", "@remotion/renderer", "esbuild"],
  experimental: {
    // optimize package imports for performance
    optimizePackageImports: ['lucide-react', 'three', 'framer-motion'],
  },
};

export default nextConfig;
