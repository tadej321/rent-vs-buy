import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/shared/i18n/request.ts');

const nextConfig: NextConfig = {
  transpilePackages: ['@rent-vs-buy/calculations', '@rent-vs-buy/comparison-engine', '@rent-vs-buy/types'],
};

export default withNextIntl(nextConfig);
