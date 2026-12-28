import type { PrismaClient } from '@forge/database'
import type { DayCount, PlatformStats, Store, TaskType } from '@forge/shared'

const asDate = (day: string) => new Date(`${day}T00:00:00Z`)
const asDay = (date: Date) => date.toISOString().slice(0, 10)

export function prismaStore(prisma: PrismaClient, userId: string): Store {
  return {
    async profile() {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { profile: true },
      })
      if (!user) return null
      const { profile } = user
      return {
        id: user.id,
        email: user.email,
        kind: 'account',
        timezone: profile?.timezone ?? 'UTC',
        interviewOn: profile?.interviewOn ? asDay(profile.interviewOn) : null,
        startRound: profile?.startRound ?? null,
        displayName: profile?.displayName ?? null,
        bio: profile?.bio ?? null,
      }
    },
    async savePlan({ interviewOn, ...plan }) {
      const data = {
        ...plan,
        // Undefined leaves the date as it is, null removes it.
        interviewOn: interviewOn ? asDate(interviewOn) : interviewOn,
      }
      await prisma.profile.upsert({ where: { userId }, update: data, create: { userId, ...data } })
    },
    async deleteEverything() {
      await prisma.user.deleteMany({ where: { id: userId } })
    },

    async accounts() {
      const rows = await prisma.codingAccount.findMany({
        where: { userId },
        include: { stats: { orderBy: { capturedAt: 'desc' }, take: 1 } },
      })
      return rows.map(({ platform, handle, stats: [stats] }) => ({
        platform,
        handle,
        stats: stats
          ? {
              handle,
              solvedCount: stats.solvedCount,
              rating: stats.rating,
              maxRating: stats.maxRating,
              rank: stats.rank,
              streak: stats.streak,
              details: stats.details as PlatformStats['details'],
              capturedAt: stats.capturedAt.toISOString(),
            }
          : null,
      }))
    },
    async saveAccount(platform, { handle, capturedAt, ...stats }) {
      const row = { ...stats, capturedAt: new Date(capturedAt) }
      await prisma.codingAccount.upsert({
        where: { userId_platform: { userId, platform } },
        update: { handle, stats: { deleteMany: {}, create: row } },
        create: { userId, platform, handle, stats: { create: row } },
      })
    },
    async removeAccount(platform) {
      await prisma.codingAccount.deleteMany({ where: { userId, platform } })
    },

    async tasks(day) {
      const rows = await prisma.dailyTask.findMany({
        where: { userId, date: asDate(day) },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: { id: true, type: true, title: true, url: true, status: true },
      })
      return rows.map((row) => ({ ...row, type: row.type as TaskType }))
    },
    async addTasks(day, tasks) {
      await prisma.dailyTask.createMany({
        data: tasks.map((task) => ({ ...task, userId, date: asDate(day) })),
        skipDuplicates: true,
      })
    },
    async moveTask(id, to) {
      await prisma.dailyTask.updateMany({ where: { id, userId }, data: { status: to } })
    },
    async replaceTask(id, title, url) {
      await prisma.dailyTask.updateMany({
        where: { id, userId, status: { not: 'COMPLETED' } },
        data: { title, url },
      })
    },
    async removeTask(id) {
      await prisma.dailyTask.deleteMany({ where: { id, userId } })
    },
    async days() {
      const rows = await prisma.dailyTask.groupBy({
        by: ['date', 'status', 'type'],
        where: { userId },
        _count: true,
      })
      const days = new Map<string, DayCount>()
      for (const row of rows) {
        const day = asDay(row.date)
        const count = days.get(day) ?? { day, done: 0, problems: 0, total: 0 }
        count.total += row._count
        if (row.status === 'COMPLETED') {
          count.done += row._count
          if (row.type === 'LEETCODE_DAILY') count.problems += row._count
        }
        days.set(day, count)
      }
      return [...days.values()]
    },

    async solved() {
      return prisma.solvedProblem.findMany({
        where: { userId },
        select: { slug: true, confident: true },
      })
    },
    async saveSolved(list) {
      await prisma.$transaction(
        list.map(({ slug, confident }) =>
          prisma.solvedProblem.upsert({
            where: { userId_slug: { userId, slug } },
            update: { confident },
            create: { userId, slug, confident },
          }),
        ),
      )
    },
    async removeSolved(slug) {
      await prisma.solvedProblem.deleteMany({ where: { userId, slug } })
    },

    async cards() {
      const rows = await prisma.revisionItem.findMany({
        where: { userId },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      })
      return rows.map((row) => ({
        id: row.id,
        title: row.title,
        topic: row.topic,
        difficulty: row.difficulty,
        notes: row.notes,
        solutionUrl: row.solutionUrl,
        nextReviewAt: row.nextReviewAt.toISOString(),
        intervalDays: row.intervalDays,
        reviewCount: row.reviewCount,
      }))
    },
    async addCard(card) {
      await prisma.revisionItem.createMany({ data: { ...card, userId }, skipDuplicates: true })
    },
    async reviewCard(before, { intervalDays, reviewCount, nextReviewAt }) {
      await prisma.revisionItem.updateMany({
        where: { id: before.id, userId, reviewCount: before.reviewCount },
        data: { intervalDays, reviewCount, nextReviewAt },
      })
    },
    async removeCard(id) {
      await prisma.revisionItem.deleteMany({ where: { id, userId } })
    },
  }
}
