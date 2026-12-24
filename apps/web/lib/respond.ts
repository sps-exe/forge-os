import { NextResponse } from 'next/server'
import { Prisma } from '@forge/database'
import { ForgeError } from '@forge/shared'

/** Turns a database error into the real reason, or null if it is a mistake in our code. */
export function databaseProblem(error: unknown): string | null {
  const code = error instanceof Prisma.PrismaClientKnownRequestError ? error.code : ''
  // The code is newer than the database: a table or a column is still missing.
  if (code === 'P2021' || code === 'P2022')
    return 'Accounts are being updated, so your plan cannot be opened yet. Your saved work is safe. Until then, use Forge OS without an account at /try.'
  // P1xxx: the database could not be reached, for example while it is asleep.
  if (code.startsWith('P1') || error instanceof Prisma.PrismaClientInitializationError)
    return 'The database with your saved work is not answering. Try again in a minute.'
  return null
}

export async function respond(work: () => Promise<unknown>) {
  try {
    return NextResponse.json({ data: (await work()) ?? null })
  } catch (error) {
    if (error instanceof ForgeError)
      return NextResponse.json({ error: error.message }, { status: error.status })
    console.error(error)
    const reason = databaseProblem(error)
    return reason
      ? NextResponse.json({ error: reason }, { status: 503 })
      : NextResponse.json(
          { error: 'Forge OS made a mistake here. Nothing was lost. Try again.' },
          { status: 500 },
        )
  }
}
