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
| `lib/drafts.ts` | Data-access repository: list, search, get, create, update, delete, change notifications, and the one-time welcome post. |
| `lib/tags.ts` | Timeline tag rules (limits, normalization) and the `localStorage`-backed tag store. |
| `components/timeline-provider.tsx` | Shared timeline state: the user's tags and the selected tab. |
| `components/feed-tabs.tsx` | Timeline header: the fixed "All" tab, user tags, and the tag manager. |
| `components/compose-box.tsx` | X-style composer that writes a draft to IndexedDB. |
| `components/tag-picker.tsx` | Composer panel for choosing (or clearing) a post's tag. |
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

### Timeline tags

The timeline always starts with an "All" tab. Next to it, the user can add up
to five of their own tags with the `+` control on the left of the tab strip;
that popover also removes tags.

- The tag list is a UI preference, not post data, so it lives in
  `localStorage` under `timeline:tags` and is read with
  `useSyncExternalStore`.
- A draft stores an optional `tag` string in IndexedDB. Posts without a tag
  appear under "All" only, and removing a tag leaves its posts untouched.
- The composer's tag button (the tag icon that replaced the schedule icon)
  picks one of the existing tags or "No tag".

### Where data lives

Drafts are scoped to the browser profile and origin. They survive page
refreshes and restarts, but they do **not** sync across browsers, devices, or
private windows. Clearing site data for the app deletes the drafts.

### Welcome post

The first visit seeds one post from `@draftx` that explains what Drafts is. It
is an ordinary local draft: it can be liked or deleted. A
`localStorage` marker (`drafts:welcome-seeded`) is written when it is created,
so deleting it is permanent and the next visit does not add it back.

The app icon (`app/icon.svg`) is a pencil mark in the accent colour, matching
the `draftx` avatar.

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
