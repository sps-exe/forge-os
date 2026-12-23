import { describe, expect, it } from 'vitest'
import { Prisma } from '@forge/database'
import { databaseProblem } from './respond'

const failure = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('x', { code, clientVersion: '6' })

describe('database errors', () => {
  it('says that accounts are being updated when the database has the old layout', () => {
    expect(databaseProblem(failure('P2021'))).toContain('being updated')
    expect(databaseProblem(failure('P2022'))).toContain('being updated')
  })

  it('says that the database is not answering', () => {
    expect(databaseProblem(failure('P1001'))).toContain('not answering')
  })

  it('does not blame the database for other mistakes', () => {
    expect(databaseProblem(failure('P2002'))).toBeNull()
    expect(databaseProblem(new TypeError('x'))).toBeNull()
  })
})
