This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

**1. Install dependencies** (this also runs `prisma generate`):

```bash
npm install
```

**2. Create your `.env`** from the template, then point `DATABASE_URL` at a MySQL/MariaDB
database you can reach and set `JWT_SECRET` to a long random string:

```bash
cp .env.example .env
```

**3. Create the tables and load the Bangladesh location data** (divisions, districts,
upazilas/thanas, areas). Without this step the location dropdowns come back empty —
the data lives in `prisma/seed.ts`, not in the database dump:

```bash
npm run db:setup     # = prisma migrate deploy && prisma db seed
```

Run `npm run db:seed` on its own any time you want to re-load the location data; the seed
upserts by slug, so running it twice is safe.

**4. Run the development server:**

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

> **Already have the tables** (created earlier with `prisma db push`)? Baseline the existing
> database once instead of running the migration:
> `npx prisma migrate resolve --applied 0_init`, then `npm run db:seed`.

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
# nestora
