import { afterAll, describe, expect, it } from 'vitest'
import { PrismaClient } from '@forge/database'
import { storeCases } from '../../../packages/shared/src/store-cases'
import { prismaStore } from './prisma-store'

const url = process.env.TEST_DATABASE_URL

describe.skipIf(!url)('saved in Postgres', () => {
  const prisma = new PrismaClient({ datasourceUrl: url })
  const made: string[] = []
  const newUser = async () => {
    const { id } = await prisma.user.create({ data: {} })
    made.push(id)
    return id
  }
  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: { in: made } } })
    await prisma.$disconnect()
  })

  storeCases(async () => prismaStore(prisma, await newUser()))

  it('never touches what belongs to someone else', async () => {
    const [mine, theirs] = [
      prismaStore(prisma, await newUser()),
      prismaStore(prisma, await newUser()),
    ]
    const task = {
      id: crypto.randomUUID(),
      type: 'CUSTOM',
      title: 'x',
      url: null,
      status: 'PENDING',
    } as const
    const card = {
      id: crypto.randomUUID(),
      title: 'x',
      topic: 'y',
      difficulty: 'Easy',
      notes: null,
      solutionUrl: null,
      nextReviewAt: new Date().toISOString(),
      intervalDays: 1,
      reviewCount: 0,
    }
    await theirs.addTasks('2026-12-21', [task])
    await theirs.addCard(card)

    await mine.moveTask(task.id, 'COMPLETED')
    await mine.replaceTask(task.id, 'taken', 'https://example.com')
    await mine.reviewCard(card, { ...card, reviewCount: 9 })
    await mine.removeCard(card.id)

    expect(await theirs.tasks('2026-12-21')).toEqual([task])
    expect(await theirs.cards()).toEqual([card])
    expect(await mine.tasks('2026-12-21')).toEqual([])
    expect(await mine.cards()).toEqual([])
  })
})
