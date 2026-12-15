# Drafts

A small X-style text drafting app built with Next.js, React, and TypeScript.
Drafts are stored locally in the browser with **IndexedDB** through
[Dexie.js](https://dexie.org).

There is no database server, ORM, image upload service, or backend persistence
layer. The app is text-only.

## Architecture

| Path | Responsibility |
| --- | --- |
| `lib/db/schema.ts` | The `Draft` entity interface. |
| `lib/db/index.ts` | The single Dexie instance, database version, indexes, and a client-side guard. |
| `lib/drafts.ts` | Data-access repository: list, search, get, create, update, delete, change notifications. |
| `components/compose-box.tsx` | X-style composer that writes a draft to IndexedDB. |
| `components/draft-list.tsx` | Client-side draft list with inline editing and deletion. |

IndexedDB only exists in the browser. All persistence calls run in Client
Components after hydration (effects and event handlers); the server render only
produces the page shell.

### IndexedDB schema

Database name: `drafts`, version `2`.

- `drafts` — `++id` primary key, indexes on `createdAt` and `updatedAt`.
- Version `2` drops the legacy `postImages` store from the earlier
  image-supporting version. Image data is discarded; text drafts are kept.
  Image-only drafts remain as empty text entries and can be deleted.

Schema changes belong in `lib/db/index.ts`: add a new `version(n).stores(...)`
block and an `upgrade()` callback when existing rows need to be transformed.

### Where data lives

Drafts are scoped to the browser profile and origin. They survive page
refreshes and restarts, but they do **not** sync across browsers, devices, or
private windows. Clearing site data for the app deletes the drafts.

## Setup

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). No environment variables
are required.

## Scripts

```bash
pnpm dev        # development server
pnpm build      # production build
pnpm start      # serve the production build
pnpm lint       # ESLint
pnpm typecheck  # TypeScript (tsc --noEmit)
```

## Migrating from PostgreSQL

Earlier versions of this app stored drafts in PostgreSQL (Neon) through Drizzle
ORM, with migrations in `drizzle/`. That infrastructure has been fully removed:
the database client, schema, migrations, scripts, dependencies, and
`DATABASE_URL`/`NEON_*` environment variables are gone.

Existing data in the old PostgreSQL database is **not** read by this version and
was **not** migrated automatically. It cannot be recovered from IndexedDB. If
that data is still needed, export it from the old database before shutting it
down.
