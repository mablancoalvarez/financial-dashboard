# Financial Dashboard

A platform that brings together all your investments (stocks, ETFs, funds, bitcoin, gold) spread across several brokers, and tracks them day by day: how much each part weighs, how much you are gaining or losing, and how your net worth evolves.

It is also a learning project: it is built in small steps, and every decision is explained.

## Structure

```
financial-dashboard/
├── package.json          # root: groups the packages (npm workspaces)
└── backend/              # API in Node + TypeScript
    ├── drizzle.config.ts # Drizzle settings (where the schema is, which database to connect to)
    ├── drizzle/          # generated SQL migrations: committed to git and meant to be read
    │   └── meta/         # Drizzle's bookkeeping (schema snapshots); generated, never edited by hand
    └── src/
        ├── server.ts     # starts the API (the only file that opens the real database connection)
        ├── app.ts        # builds the Express app: middleware and routes
        ├── app.test.ts   # API tests (Vitest + Supertest), no database needed
        ├── routes/       # one file per group of endpoints
        ├── auth/         # password hashing (and, later, tokens)
        ├── users/        # UserRepository: all database access for users
        ├── test/         # in-memory fakes used by the tests
        ├── middleware/   # shared request handling (404, errors)
        └── db/
            ├── schema.ts # the tables, described in TypeScript
            └── index.ts  # the database connection used by the rest of the backend
```

The frontend (React) will come in a later PR.

## Tech choices and why

| Piece | Choice | Why |
| --- | --- | --- |
| Database | PostgreSQL on [Neon](https://neon.com) (free plan) | Online multi-user platform; 1 GB free; nothing to install locally |
| Database access | [Drizzle ORM](https://orm.drizzle.team) | Queries read like SQL, and TypeScript flags wrong column names |
| HTTP framework | [Express 5](https://expressjs.com) | The most widely used Node framework; runs on top of Node to define endpoints |
| Validation | [Zod](https://zod.dev) | Checks request bodies and turns them into typed data |
| Password hashing | Argon2id ([@node-rs/argon2](https://github.com/napi-rs/node-rs)) | Current OWASP recommendation; prebuilt, nothing to compile |
| Tests | [Vitest](https://vitest.dev) + [Supertest](https://github.com/ladjs/supertest) | Fast, TypeScript out of the box; Supertest calls the API without opening a port |
| Language | TypeScript on Node 22 | Same language for frontend and backend |

Project rule: **zero cost**. Only free services and APIs.

## Getting started

You need **Node.js 22 or later**. No Docker and no local PostgreSQL required.

1. Create a free [Neon](https://neon.com) account and a project. Create a `dev` branch for development (the `main` branch will be the real database).
2. In Neon, copy the connection string of the `dev` branch.
3. Install dependencies from the repository root:
   ```bash
   npm install
   ```
4. Create your local config file and paste the connection string into it:
   ```bash
   cp backend/.env.example backend/.env
   ```
   `.env` is in `.gitignore`: it is never pushed to GitHub because it contains your password.
5. Create the tables in Neon:
   ```bash
   npm run db:migrate -w backend
   ```
6. Start the API in development mode (restarts on every file change):
   ```bash
   npm run dev -w backend
   ```
   Then open http://localhost:3000/api/health. You should see `{"status":"ok","database":"ok"}`.
7. (Optional) Browse the tables with `npm run db:studio -w backend`, in Neon's web editor, or by connecting pgAdmin with the same connection string.

## Changing the database

1. Edit `backend/src/db/schema.ts`.
2. `npm run db:generate -w backend` compares the schema with the last snapshot and writes a new `.sql` file in `backend/drizzle/`.
3. Review that `.sql`: it is exactly what will run.
4. `npm run db:migrate -w backend` applies it to the database.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev -w backend` | Starts the API and restarts it on every change |
| `npm start -w backend` | Starts the API |
| `npm test -w backend` | Runs the tests |
| `npm run typecheck -w backend` | Checks TypeScript types |
| `npm run db:generate -w backend` | Generates a SQL migration from `schema.ts` |
| `npm run db:migrate -w backend` | Applies pending migrations |
| `npm run db:studio -w backend` | Opens a table browser in your web browser |
