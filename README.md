# QueryCreek

A full-stack web app that helps writers track the query letters they send to literary agents, share them, and learn from the responses other writers received.

## Features

- Submit query letters with genre, age category, dates, and the agent's response
- Search and filter shared letters by agent, genre, and response type
- Agent pages, plus a watchlist of agents you follow
- Likes, comments, notifications, and private messages between writers
- Sign-up, login, password reset, data export, and account deletion

## Tech stack

| Area | Tools |
|---|---|
| Frontend | Next.js 15, React 19, Tailwind CSS, Radix UI |
| Backend | Next.js API routes, Supabase (PostgreSQL, Auth, Realtime) |
| Access control | PostgreSQL row-level security |
| Rate limiting | Upstash Redis |
| Testing and CI | Jest, React Testing Library, GitHub Actions |

## Who built what

This was a two-person project. This repository is a cleaned-up copy, so the original commit history isn't included.

- **Ella Mishne** started the project and built the original version: login and account pages, letter submission, search and filters, agent follows, likes, messaging, and the first database tables.
- **A collaborator** led much of the later refactoring, plus automated tests, CI, rate limiting, and database security work.

We also used AI coding tools, including GitHub Copilot.

## Run it locally

You need Node.js 20+, Docker, and the Supabase CLI (installed with the project).

```bash
npm install
npx supabase start          # starts a local database and prints its URL and anon key
npx supabase db reset       # creates the tables and loads fictional sample data
cp .env.local.example .env.local   # paste in the local URL and anon key
npm run dev
```

Open http://localhost:3000. Rate limiting is skipped if the Upstash values aren't set.

## Checks

```bash
npm run lint
npm test
npm run build
```

## Project structure

```
app/          Pages, API routes, and React components
lib/          API client, services, rate limiting, and utilities
supabase/     Database migrations and sample data
__tests__/    Automated tests
```
