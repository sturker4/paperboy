import type { Configuration } from 'webpack';
import path from 'path';

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['news-ingestion-package', 'paperboy-personalization'],
  
  webpack: (config: Configuration) => {
    // Normalize externals to an array and append 'canvas'
    const ext = config.externals;
    config.externals = (Array.isArray(ext) ? [...ext, 'canvas'] : ext ? [ext, 'canvas'] : ['canvas']) as Configuration['externals'];

    // Ensure local workspace packages resolve even if node_modules linking differs in CI
    config.resolve = config.resolve || {};
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      'news-ingestion-package': path.resolve(__dirname, '../../packages/news-ingestion-package/dist/index.js'),
      'paperboy-personalization': path.resolve(__dirname, '../../packages/personalization-package/dist/index.js'),
    } as NonNullable<typeof config.resolve>['alias'];
    return config;
  },
};

export default nextConfig;