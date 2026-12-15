# Drafts

A small X-style drafting app built with Next.js, React, and TypeScript. Drafts
are stored locally in the browser with **IndexedDB** through
[Dexie.js](https://dexie.org). Post images are uploaded to Cloudinary.

There is no database server, no ORM, and no backend persistence layer.

## Architecture

| Path | Responsibility |
| --- | --- |
| `lib/db/schema.ts` | Entity interfaces: `Draft`, `PostImage`, `DraftWithImages`. |
| `lib/db/index.ts` | The single Dexie instance, database name/version, indexes, and a client-side guard. |
| `lib/drafts.ts` | Data-access repository: list, search, get, create, update, delete, change notifications. |
| `app/api/uploads/route.ts` | Validates and uploads images to Cloudinary; returns public URLs. |
| `components/compose-box.tsx` | X-style composer; uploads images, then writes the draft to IndexedDB. |
| `components/draft-list.tsx` | Client-side draft list with inline editing and deletion. |

IndexedDB only exists in the browser. All persistence calls run in Client
Components after hydration (effects and event handlers); the server render only
produces the page shell. The Cloudinary API secret stays on the server in the
upload route.

### IndexedDB schema

Database name: `drafts`, version `1`.

- `drafts` — `++id` primary key, indexes on `createdAt` and `updatedAt`.
- `postImages` — `++id` primary key, index on `postId`, compound index
  `[postId+position]` for stable image order.

Schema changes belong in `lib/db/index.ts`: add a new `version(n).stores(...)`
block and an `upgrade()` callback when existing rows need to be transformed.

### Where data lives

Drafts are scoped to the browser profile and origin. They survive page
refreshes and restarts, but they do **not** sync across browsers, devices, or
private windows. Clearing site data for the app deletes the drafts.

## Setup

```bash
pnpm install
cp .env.example .env.local
```

Fill in the Cloudinary credentials in `.env.local`:

```bash
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

These are only needed for image uploads. Text-only drafts work without them.

Start the app:

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

Limits: up to 3 images per draft, 8 MB each.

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
