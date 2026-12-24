import NextAuth from 'next-auth'
import GitHub from 'next-auth/providers/github'
import Google from 'next-auth/providers/google'
import { PrismaAdapter } from '@auth/prisma-adapter'
import { prisma } from '@forge/database'

const env = process.env
const canSave = Boolean(env.AUTH_SECRET && env.DATABASE_URL)

/** Only the buttons that can work are shown on the sign-in page. */
export const signInWith = {
  github: Boolean(canSave && env.AUTH_GITHUB_ID && env.AUTH_GITHUB_SECRET),
  google: Boolean(canSave && env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET),
}

const nextAuth = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: 'jwt' },
  pages: { signIn: '/sign-in', error: '/sign-in' },
  // The access tokens are never used, so they are not saved.
  providers: [
    ...(signInWith.github ? [GitHub({ account: () => ({}) })] : []),
    ...(signInWith.google ? [Google({ account: () => ({}) })] : []),
  ],
  events: {
    async signIn({ user, account, profile }) {
      if (account?.provider !== 'github' || !user.id || !profile?.login) return
      const handle = String(profile.login)
      const key = { userId: user.id, platform: 'GITHUB' as const }
      const saved = await prisma.codingAccount.findUnique({ where: { userId_platform: key } })
      if (saved?.handle === handle) return
      await prisma.codingAccount.upsert({
        where: { userId_platform: key },
        update: { handle, verified: true, stats: { deleteMany: {} } },
        create: { ...key, handle, verified: true },
      })
    },
  },
  callbacks: {
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub
      return session
    },
  },
})

export const { handlers, signIn, signOut } = nextAuth

/** The id of the signed-in person, or null. Nobody is signed in while AUTH_SECRET is missing. */
export async function currentUserId(): Promise<string | null> {
  if (!canSave) return null
  return (await nextAuth.auth())?.user?.id ?? null
}
