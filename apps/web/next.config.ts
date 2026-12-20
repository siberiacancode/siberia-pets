import type { NextConfig } from 'next';

const config: NextConfig = {
  basePath: '/pets',
  output: 'export',
  trailingSlash: true,
  transpilePackages: ['@siberia-pets/core'],
  images: { unoptimized: true }
};
export default config;
