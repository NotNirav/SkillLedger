import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['jspdf', 'jspdf-autotable'],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
