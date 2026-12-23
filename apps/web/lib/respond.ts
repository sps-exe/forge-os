import { NextResponse } from 'next/server'
import { Prisma } from '@forge/database'
import { ForgeError } from '@forge/shared'

/** P1xxx codes mean that the database could not be reached, for example while it is asleep. */
const databaseIsDown = (error: unknown) =>
  error instanceof Prisma.PrismaClientInitializationError ||
  (error instanceof Prisma.PrismaClientKnownRequestError && error.code.startsWith('P1'))

export async function respond(work: () => Promise<unknown>) {
  try {
    return NextResponse.json({ data: (await work()) ?? null })
  } catch (error) {
    if (error instanceof ForgeError)
      return NextResponse.json({ error: error.message }, { status: error.status })
    console.error(error)
    return databaseIsDown(error)
      ? NextResponse.json(
          { error: 'The database with your saved work is not answering. Try again in a minute.' },
          { status: 503 },
        )
      : NextResponse.json(
          { error: 'Forge OS made a mistake here. Nothing was lost. Try again.' },
          { status: 500 },
        )
  }
}
