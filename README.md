# Forge OS

Tells you which coding problem to solve today, brings it back before you forget it, and fits the plan to your interview date.

**Try it: https://forge-app-sps-exe.vercel.app/try** (sample data, no account needed)

![A chain with one link for each day of practice, above a brick furnace with a hammer over a hot bar on the anvil](docs/today.webp)

_This is the sample that opens at the link above._

## Why

People preparing for coding interviews lose time deciding what to practise, forget problems they already solved, and stop after a few busy days. This is one page to open each day that takes care of all three. [How it works, in plain words](docs/HOW-IT-WORKS.md).

## What it does

- **Puts your three coding sites on one screen.** LeetCode, Codeforces and GitHub sit side by side with your numbers and whether today's work is done
- **Ticks tasks by itself.** Each day brings a Codeforces problem just above your rating and one GitHub contribution. When the site shows the work, the task is finished without a button press. When LeetCode shows that you solved today's problem, it asks how it went
- **Names today's problem.** The plan has 72 free LeetCode problems, six for each of 12 interview topics. You meet every topic early, then again with harder problems
- **Fits your interview date.** It sets one to three problems a day, and says so when there is not enough time for all of them
- **Turns the problems you finish here into cards.** A card comes back after 1, 3, 7, 14 and 30 days. If you forget it, it starts again from one day
- **Shows your weak topics**, based on where you needed help or forgot a card
- **Turns your days into a chain.** One task a day adds a link, and one missed day a week is forgiven
- **Gives points, levels, weekly goals and 13 badges**, all counted from what you really finished
- **Finds small open-source jobs** in well-known TypeScript, Python, Go and Rust projects that nobody has taken yet
- **Lists the next LeetCode and Codeforces contests**, and puts them in your calendar
- **Shows the longer story** on the Progress page: rating charts and the GitHub calendar
- **Tells you the news**: a card that is due, a contest that starts soon, a badge you won
- **Explains itself.** After each action it says what happened, why, and what would go wrong without it

- **Keeps your history.** The last days are listed with what you finished, under a calendar of 14 weeks

The forge at the top is the progress bar: every finished task is a hammer blow that bends the hot iron and feeds the fire, until the iron closes, flies to the chain and the day is stamped as done. Press Ctrl+K to jump to any page.

## How it works

All rules live in one class, `Forge`, which only knows a small `Store` interface. There are two stores: Postgres for accounts, and the browser for `/try`. Both go through the same input checks, so the version without an account runs the real app.

| Path                | Purpose                                                                              |
| ------------------- | ------------------------------------------------------------------------------------ |
| `packages/shared`   | The plan, streaks, review steps, input checks and the browser store                  |
| `packages/database` | The Prisma schema                                                                    |
| `apps/web`          | The Next.js site, sign-in, the Postgres store, and one function for each coding site |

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

| Variable                               | What it is                                     |
| -------------------------------------- | ---------------------------------------------- |
| `DATABASE_URL`                         | A PostgreSQL database                          |
| `AUTH_SECRET`                          | A long random text that signs the login cookie |
| `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` | A GitHub OAuth app, to sign in with GitHub     |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | A Google OAuth client, to sign in with Google  |

One sign-in provider is enough. Its callback address is `/api/auth/callback/github` or `/api/auth/callback/google` on your site.

## Tests

`pnpm test` runs the unit tests. The same set of cases runs against both stores. The Postgres half needs `TEST_DATABASE_URL`, and is skipped without it. The checks run on every pull request.

## Limits

- LeetCode only shows the last 20 solved problems, so older ones are not noticed. Use "I know this one" for those.
- The LeetCode and GitHub numbers are read the way their own public pages do it. If a site changes that, its numbers stop until the code is updated. The plan and the cards keep working.
- Without an account, everything is saved in one browser and is lost if you clear its data. Settings can download a copy and load it again.
- The sample at `/try` is made fresh each day until you change something in it. After that it is yours.
- Sites are read when you open the page or press "Check again", not in the background. A new solve can take a few minutes to show, and GitHub counts a day by its own clock. Every task can also be ticked by hand.
- There are no reminders by email or phone, and the list of news you have read stays on one device.
