/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    // ESLint errors will now fail the build - recommended for production
    // Previously: ignoreDuringBuilds: true (security risk - hid linting issues)
    ignoreDuringBuilds: false,
  },
  // Exclude test/debug pages from production builds
  async redirects() {
    if (process.env.NODE_ENV === 'production') {
      return [
        {
          source: '/test-connection',
          destination: '/404',
          permanent: true,
        },
        {
          source: '/simple-test',
          destination: '/404',
          permanent: true,
        },
        {
          source: '/test-messages',
          destination: '/404',
          permanent: true,
        },
        {
          source: '/test-agent-follows',
          destination: '/404',
          permanent: true,
        },
        {
          source: '/test-likes',
          destination: '/404',
          permanent: true,
        },
        {
          source: '/debug-messages',
          destination: '/404',
          permanent: true,
        },
        {
          source: '/debug',
          destination: '/404',
          permanent: true,
        },
        {
          source: '/debug-signup',
          destination: '/404',
          permanent: true,
        },
        {
          source: '/diagnose',
          destination: '/404',
          permanent: true,
        },
        {
          source: '/manual-user-creation',
          destination: '/404',
          permanent: true,
        },
      ];
    }
    return [];
  },
};

export default nextConfig;
