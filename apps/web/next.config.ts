import type { NextConfig } from 'next'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

const rootEnv = join(__dirname, '../../.env')
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv)

/** Addresses from the first version. */
const moved = {
  '/dashboard': '/today',
  '/tasks': '/today',
  '/open-source': '/today',
  '/revision': '/cards',
  '/quests': '/progress',
  '/achievements': '/progress',
  '/leetcode': '/progress',
  '/codeforces': '/progress',
  '/github': '/progress',
}

const nextConfig: NextConfig = {
  outputFileTracingRoot: join(__dirname, '../../'),
  transpilePackages: ['@forge/shared', '@forge/database'],
  // `pnpm lint` covers the whole repository, including this app.
  eslint: { ignoreDuringBuilds: true },
  async redirects() {
    return Object.entries(moved).map(([source, destination]) => ({
      source,
      destination,
      permanent: false,
    }))
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
        ],
      },
    ]
  },
}

export default nextConfig
