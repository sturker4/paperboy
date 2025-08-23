import type { Configuration } from 'webpack';

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['news-ingestion-package', 'paperboy-personalization'],
  
  webpack: (config: Configuration) => {
    // Normalize externals to an array and append 'canvas'
    const ext = config.externals;
    config.externals = (Array.isArray(ext) ? [...ext, 'canvas'] : ext ? [ext, 'canvas'] : ['canvas']) as Configuration['externals'];
    return config;
  },
};

export default nextConfig;