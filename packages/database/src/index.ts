import { PrismaClient } from '@prisma/client'

// Next.js reloads modules in development, so the client is kept on globalThis to reuse connections.
const cached = globalThis as unknown as { prisma?: PrismaClient }

export const prisma = cached.prisma ?? new PrismaClient({ log: ['error'] })

if (process.env.NODE_ENV !== 'production') cached.prisma = prisma

export * from '@prisma/client'
