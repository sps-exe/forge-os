# Forge OS

Tells you which coding problem to solve today, brings it back before you forget it, and fits the plan to your interview date.

**Try it: https://forge-app-sps-exe.vercel.app/try** (sample data, no account needed)

![A forge with a fire and a half-finished blade, above today's task and the days left until the interview](docs/today.webp)

*This is the sample that opens at the link above.*

## Why

People preparing for coding interviews lose time deciding what to practise, forget problems they already solved, and stop after a few busy days. This is one page to open each day that takes care of all three.

## What it does

- **Names today's problem.** The plan has 72 free LeetCode problems, six for each of 12 interview topics. You meet every topic early, then again with harder problems
- **Fits your interview date.** It sets one to three problems a day, and says so when there is not enough time for all of them
- **Turns the problems you finish here into cards.** A card comes back after 1, 3, 7, 14 and 30 days. If you forget it, it starts again from one day
- **Shows your weak topics**, based on where you needed help or forgot a card
- **Keeps your streak alive.** One task a day is enough, and one missed day a week is forgiven
- **Lists the next LeetCode and Codeforces contests**, and puts them in your calendar
- **Checks your last 20 solved LeetCode problems** if you add your username, and ticks off those in the plan. It also shows your Codeforces and GitHub numbers
- **Shows its reasons.** You can see why this problem is next, how the pace and the finish date are worked out, and play through what remembering or forgetting does to a card

The forge at the top is the progress bar: every finished task turns a piece of hot iron into blade, the fire grows with your streak, and each day you practise this week hangs a small blade on the wall.

## How it works

All rules live in one class, `Forge`, which only knows a small `Store` interface. There are two stores: Postgres for accounts, and the browser for `/try`. Both go through the same input checks, so the version without an account runs the real app.

| Path | Purpose |
| --- | --- |
| `packages/shared` | The plan, streaks, review steps, input checks and the browser store |
| `packages/database` | The Prisma schema |
| `apps/web` | The Next.js site, sign-in, the Postgres store, and one function for each coding site |

Built with Next.js, React, TypeScript, Tailwind CSS, Prisma, PostgreSQL and Auth.js.

## Run it locally

Needs [Node.js](https://nodejs.org) 22 and [pnpm](https://pnpm.io).

```bash
git clone https://github.com/sps-exe/forge-os.git
cd forge-os
pnpm install
pnpm dev
```

Open http://localhost:3100. The version without an account works right away.

To use accounts, copy `.env.example` to `.env`, fill it in, and run `pnpm db:push` to create the tables.

The build never changes the database. After an update that changes `packages/database/prisma/schema.prisma`, make a backup, look at the difference with `prisma migrate diff`, and run `pnpm db:push` once before the new version goes live. Until then, accounts show a message and the version without an account keeps working.

| Variable | What it is |
| --- | --- |
| `DATABASE_URL` | A PostgreSQL database |
| `AUTH_SECRET` | A long random text that signs the login cookie |
| `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` | A GitHub OAuth app, to sign in with GitHub |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | A Google OAuth client, to sign in with Google |

One sign-in provider is enough. Its callback address is `/api/auth/callback/github` or `/api/auth/callback/google` on your site.

## Tests

`pnpm test` runs the unit tests. The same set of cases runs against both stores. The Postgres half needs `TEST_DATABASE_URL`, and is skipped without it. The checks run on every pull request.

## Limits

- LeetCode only shows the last 20 solved problems, so older ones are not noticed. Use "I know this one" for those.
- The LeetCode and GitHub numbers are read the way their own public pages do it. If a site changes that, its numbers stop until the code is updated. The plan and the cards keep working.
- Without an account, everything is saved in one browser and is lost if you clear its data.
- There are no reminders by email or phone.
