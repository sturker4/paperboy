/** @type {import('next').NextConfig} */
const nextConfig = {
  // Add this option:
  transpilePackages: ['news-ingestion-package', 'paperboy-personalization'],
};

export default nextConfig;