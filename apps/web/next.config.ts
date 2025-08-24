import type { Configuration } from 'webpack';
import path from 'path';

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: { esmExternals: 'loose' },
  transpilePackages: ['news-ingestion-package', 'paperboy-personalization'],
};

export default nextConfig;