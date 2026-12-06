import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@icutz/shared'],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
