This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Database

Postgres on Neon backs the drafts list through Drizzle ORM. `neon deploy`
provisions the branch and writes the connection strings to `.env.local`
(or `.env`):

- `DATABASE_URL` — pooled connection used by the app at runtime (`lib/db.ts`)
- `DATABASE_URL_UNPOOLED` — direct connection used by drizzle-kit and migrations

Post images are uploaded to Cloudinary and stored in `post_images` (up to 3
per post). Add `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and
`CLOUDINARY_API_SECRET` to `.env.local`.

The schema is defined in `lib/schema.ts`; queries live in `lib/drafts.ts`.

```bash
npm run db:generate   # generate a migration after changing lib/schema.ts
npm run db:migrate    # apply migrations from drizzle/
npm run db:check      # check migration history
```

Migrations live in `drizzle/` and are tracked by Drizzle in
`drizzle.__drizzle_migrations`.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
