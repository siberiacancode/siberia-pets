import type { NextConfig } from 'next';

const config: NextConfig = {
  basePath: '/pets',
  output: 'export',
  trailingSlash: true,
  transpilePackages: ['@siberia-pets/core', '@siberia-pets/pet-card'],
  images: { unoptimized: true }
};
export default config;
