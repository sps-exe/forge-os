# How Forge OS works

This page explains the whole project in plain words: what it is for, how each part works, and why it was built that way. The end has questions an interviewer may ask, with short answers.

## The problem

Three things go wrong when people practise for coding interviews:

1. They lose time choosing what to practise, and mostly choose topics they already like.
2. They forget problems they solved two weeks ago.
3. They stop after a few busy days.

Forge OS answers each one: it names one problem for today, it brings old problems back before they are forgotten, and it shows the days as a chain that is a pity to break.

## The picture behind it

Iron can only be shaped while it is hot, and it cools down on its own. Memory is similar.

- **Hot and cold.** Warm colours mean "now", blue means "resting". A card is pale yellow right after you look at it, turns orange and red, and is blue when it comes back.
- **The chain.** Every day with practice is one link. On the anvil lies today's link: a straight bar in the morning, closed when all tasks are done.
- **The colours.** Polished steel turns deep blue at about 300 °C, and smiths use that colour on purpose. Glowing iron is yellow to red. Blue and orange are opposite each other on the colour wheel, so the hot things stand out by themselves.

## What happens on one day

1. You open **Today**. The app works out your list: old cards that are due, one to three new problems, and one interview question.
2. You solve the problem on LeetCode and say how it went. If you needed help, it comes back tomorrow. If not, in 3 days.
3. The hammer hits, the bar bends, and a note says what happened, why, and what would go wrong without it.
4. The first finished task of a day already keeps the chain. All of them close the link.

## The rules

All rules are in `packages/shared/src`. They do not know about web pages or databases.

### Which problem is next (`plan.ts`)

There are 12 topics with 6 LeetCode problems each. They are split into 3 rounds, from easy to hard, with 2 problems per topic in each round. The plan takes the first problem of every topic, then the second one, then moves to the next round. So you meet all topics in the first 12 problems.

### How many a day (`plan.ts`)

`problems left ÷ days left`, rounded up, with at most 3 a day. If they do not all fit, the app says how many fit. On the day of the interview there are no new problems.

One detail: the number is worked out from how the day _began_. Otherwise the target would change while you work.

### When a card comes back (`plan.ts`)

After 1, 3, 7, 14 and then every 30 days. Remember it, and it moves one step up. Forget it, and it goes back to 1. This is called spaced repetition, and these fixed steps are a simple form of the Leitner system.

### The chain (`days.ts`)

A day counts if at least one task is finished. One missed day is forgiven, but not a second one within 7 days. A day is a calendar date such as `2026-12-28` in your own time zone, not a moment in time, because "yesterday" is not always 24 hours ago. If you move west, work already dated "tomorrow" still counts.

### Points, levels, weekly goals and badges (`goals.ts`)

A problem gives 25 points, any other task 10. Streaks of 3, 7, 14 and 30 days give 100, and weekly goals give 80 to 150. Level _n_ starts at (n − 1)² × 100 points.

A change to your level or interview date also changes the open problems of the same day.

**Points are never saved.** They are counted again from the finished tasks each time. That removes a whole group of bugs: pressing done and undo cannot create points, two open tabs cannot count something twice, and the number cannot drift away from what really happened.

### Other sites (`apps/web/lib`)

- LeetCode: the same public data its own pages use. If a problem from your plan is among your last 20 solved ones, it gets ticked off.
- Codeforces: its public API.
- GitHub: the public contribution calendar, and the API for followers, stars and open issues.

If a site does not answer, the last saved numbers are shown and marked as old. Contests say which site is missing, so an outage never looks like "no contests".

## How a task ticks itself

| Site | Where it is read | The task counts as done when |
|------|------------------|------------------------------|
| LeetCode | the last 20 accepted problems | today's plan problem newly appears there |
| Codeforces | your last 40 submissions | one accepted today has at least the rating asked for |
| GitHub | the public contribution calendar | the newest day with a contribution is today |

The rules are in `packages/shared/src/proof.ts`. LeetCode is only trusted for solves that show up
after the first read, so connecting your name never finishes a task behind your back, and undoing
a tick stays undone. If a site is down, the last saved numbers stay and the buttons still work.

## How the code is arranged

```text
           Page (React)
                |
       router.ts: checks every input
                |
          Forge: all the rules
                |
         Store (an interface)
           /              \
  Browser (/try)      Postgres (accounts)
```

The same `Forge` class runs in two places. With an account it runs on the server and saves to Postgres. At `/try` it runs inside the browser and saves to `localStorage`. The version without an account is therefore the real app and not a copy of it.

The browser data is checked each time it is read. Damaged data is set aside and a fresh sample opens, instead of a broken page. The sample is made again each day, but never after you have changed something in it.

Tests use this too. `store-cases.ts` is one list of stories ("solve a problem, go to the next day, the card is there"), and it is played against both stores.

## The forge at the top (`apps/web/lib/smithy.ts`)

It is drawn on a canvas with no extra library.

- **Layout.** The chain is placed first, and everything under it is sized to the room that is left, so the raised hammer can never reach a link.
- **Furnace.** A brick arch with three layers of flame. The flames grow with today's share of finished tasks.
- **Finished day.** The closed link is held big above the anvil, flies to the chain, and a plate says which day it was.
- **Chain.** Each joint is a point that remembers where it was a moment ago, so it keeps moving on its own. After each step, neighbours are pulled back to the right distance. This is Verlet integration. You can grab it.
- **Bar.** The middle line of the bar is walked in small steps, turning a little at each one. How much it turns grows from "not at all" to "exactly a closed link".
- **Sparks** are points with speed and gravity that bounce once on the floor.

It pauses when it is off the screen, and people who ask their system for less motion get a still picture.

## Staying safe

- Every request is checked by `router.ts` before it reaches the rules. Links must start with `http://` or `https://`, so nobody can save a link that runs code.
- With an account, every database query includes the id of the signed-in person. A test tries to change another person's tasks and cards, and must fail.
- The login cookie is signed with `AUTH_SECRET`. Without that secret, sign-in is switched off instead of using a default.
- The access tokens from GitHub and Google are not saved, because the app never needs them.
- Lookups are limited to 20 a minute for each visitor.

## Questions an interviewer may ask

**Why not store the points in a table?**
They can be worked out from data that is there anyway. A stored total has to be updated in every place that changes a task, and one forgotten place makes it wrong forever. If counting became slow for people with years of history, I would save a sum per month and only count the current one again.

**What if two tabs open the page at the same moment?**
Each daily task has a fixed id made of person, day and number. Both tabs try to create the same id, and the database keeps only one.

**What happens if saving fails halfway?**
Finishing a problem takes three steps: mark it solved, make the card, mark the task as done. The task comes last, and each step can safely run twice. So after a failure you press the button again.

**Why an interface for storage?**
It lets the same rules run in the browser and on the server, and makes tests fast, because most of them need no database.

**How do you hold a limit when many requests arrive at once?**
The limit is checked before saving and counted again after it. A request that finds the count too high takes its own row back. In a burst this can refuse a few too many, but the limit is never passed, and it needs no lock.

**What was the hardest bug?**
Dates. For example, "24 hours from now" is the wrong day on the evening before the clocks change. A card promised for tomorrow came back a day late. There is a test for exactly that night now.

**Why fixed steps and not a smarter algorithm such as SM-2?**
Anyone can predict 1, 3, 7, 14, 30, and the app can show it as a picture. Interviews are weeks away, not years, so a finer schedule would change little.

**Why a canvas and not a 3D library?**
The scene is flat, so a library would add hundreds of kilobytes for things it does not use.

**What are the limits?**
Read marks in the news list stay on one device. The LeetCode and GitHub calendar numbers depend on pages that can change. The lookup limit is counted per server copy, which is fine for a small site but not for a large one.
