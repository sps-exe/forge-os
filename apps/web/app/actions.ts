'use server'

import { cookies } from 'next/headers'
import { signIn, signOut } from '@/lib/auth'
import { TRIAL_COOKIE } from '@/lib/trial'

export async function startSignIn(provider: 'github' | 'google') {
  ;(await cookies()).delete(TRIAL_COOKIE)
  await signIn(provider, { redirectTo: '/today' })
}

export async function leave() {
  await signOut({ redirectTo: '/' })
}
