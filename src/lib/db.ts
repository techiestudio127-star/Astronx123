import fs from 'fs'
import path from 'path'
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

function createMockPrisma(): PrismaClient {
  console.warn('[AI Studio] Database not connected — using mock')
  const noOp = {
    findMany: async () => [],
    findFirst: async () => null,
    findUnique: async () => null,
    create: async (d: { data?: unknown }) => d?.data ?? {},
    update: async (d: { data?: unknown }) => d?.data ?? {},
    upsert: async (d: { create?: unknown; update?: unknown }) => d?.create ?? d?.update ?? {},
    delete: async () => ({}),
    deleteMany: async () => ({ count: 0 }),
    count: async () => 0,
  }
  const proxy: PrismaClient = new Proxy({} as PrismaClient, {
    get: (_target, prop) => {
      if (prop === '$transaction') {
        return async (arg: unknown) =>
          Array.isArray(arg)
            ? Promise.all(arg)
            : typeof arg === 'function'
              ? arg(proxy)
              : []
      }
      if (prop === '$connect' || prop === '$disconnect') {
        return async () => undefined
      }
      return noOp
    },
  })
  return proxy
}

function createPrismaClient(): PrismaClient {
  try {
    const localDb = path.resolve(process.cwd(), 'db', 'custom.db')
    const url =
      process.env.DATABASE_URL ||
      (fs.existsSync(localDb) ? `file:${localDb}` : undefined)
    if (!url) {
      return createMockPrisma()
    }
    return new PrismaClient({
      datasources: { db: { url } },
      log: process.env.NODE_ENV === 'production' ? ['error'] : ['query', 'error'],
    })
  } catch {
    return createMockPrisma()
  }
}

export const db: PrismaClient = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
