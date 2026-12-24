import { prisma } from '@forge/database'
import { Forge, ForgeError, handle } from '@forge/shared'
import { currentUserId } from '@/lib/auth'
import { prismaStore } from '@/lib/prisma-store'
import { respond } from '@/lib/respond'
import { lookup } from '@/lib/sites'
import { slowDown } from '@/lib/slow-down'

async function run(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params
  return respond(async () => {
    const userId = await currentUserId()
    if (!userId) throw new ForgeError(401, 'Please sign in again.')
    const body = request.method === 'GET' ? undefined : await request.json().catch(() => undefined)
    const forge = new Forge(prismaStore(prisma, userId), async (platform, name) => {
      slowDown(userId)
      return lookup(platform, name)
    })
    return handle(forge, request.method, path.join('/'), body)
  })
}

export { run as GET, run as POST, run as PATCH, run as DELETE }
