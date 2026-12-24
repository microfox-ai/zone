This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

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

## Zone Music: the homepage and /admin

The homepage (`app/page.tsx`, `components/zone`) is one canvas with no scrollbars: every released track
is a small square under its number and title, set wide apart with every other column half a square
lower, and the canvas is moved in any direction by dragging, the wheel or trackpad, or the arrow keys
(`track-canvas.tsx`; it wraps around when the tracks fill more than the screen). The page opens on one
artist, named at the top left: the one the visitor's domain belongs to (`lib/zone/sites.ts`: a line a
domain in `DOMAIN_ARTISTS`, and Get into Zone for every other address), so several domains can share
this one template. The header's menu shows another artist (`?artist=<slug>`) or all of them
(`?artist=all`), and its field searches titles, artists and genres. An artist's own pictures come from its brand folder,
picked on its admin page (Brand: a MediaMake brand kit or any folder of pictures, read in the browser and
sorted by file and folder names): the logo replaces the mark at the top left (a wide word mark stands in
for the name), the favicon is the tab icon of its domain, the profile picture is its round picture and
the banner is what a shared link shows. Each is made web-sized and kept in the store
(`lib/zone/brand.ts`), served at `/brand/<sha256>.<ext>`. A square shuts the canvas and opens the
track as a page of its own (`?track=…`): the artwork in the middle, what the track is on the right, and
on the left its store links (`lib/zone/stores.ts` knows 70 stores; a logo where a free one exists, a
lettermark otherwise), its lyrics and its description. A track with no artwork yet shows a grey pattern of its
own (`artwork.tsx`). `/about` is the About Us section of the earlier homepage, kept as it was, linked
from the header.

The artists and tracks are written on `/admin`, a hidden page: nothing links to it and search engines
are told to stay out.

- **Sign-in** is "Continue with MediaMake": MediaMake's OAuth server (authorization code with PKCE).
  This site registers itself there the first time (`/oauth/register`), so nothing is configured by hand.
  MediaMake says whose account it is (`/api/me`), and only an address on the team list gets in.
- **The team** is on `/admin/team`: admins add and remove people and set them as admin or editor. The
  first admin is set by the deployment (`ZONE_ADMIN_EMAILS`, or the hash in `lib/zone/admins.ts`) and
  cannot be removed there.
- **An artist** has its details and a song library: a Songs collection of a MediaMake Cloud Library
  space, optionally only the songs of one artist name. Sync copies the songs marked Released (never the
  internal or unreleased ones, and never the private fields) to this site. The public pages read only
  that copy.
- **Artwork** is served at `/art/<sha256>`, fetched once from MediaMake, made an 800 px WebP and kept.
- **The connection** to MediaMake is the admin's sign-in, renewed by itself, or an API key pasted on
  `/admin/connection`.

| Variable | For |
| --- | --- |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | **Required on Vercel.** Where the records are kept (keys start `zone-music:`). `KV_REST_API_URL` with `KV_REST_API_TOKEN` (what Vercel's Upstash integration sets) and `WORKER_UPSTASH_REDIS_REST_URL` with `WORKER_UPSTASH_REDIS_REST_TOKEN` are read too. Without any of them the records go in a local file, `.zone-data/store.json`, which works on a computer only: on Vercel `/admin/sign-in` says a database is missing |
| `CRON_SECRET` | Turns the daily sync on: any long random text. Vercel calls `/admin/cron/sync` once a day (`vercel.json`, 20:30 UTC) with it, and every artist's library is read again. Without it the route answers 503 and songs are only read when Sync is pressed |
| `MEDIAMAKE_URL` | Optional. Default `https://mediamake.microfox.app` |
| `ZONE_PUBLIC_URL` | Optional. This site's public address, for the sign-in's return address. Default: the address of the request |
| `ZONE_ADMIN_EMAILS` | Optional. More first admins, comma separated |
| `MEDIAMAKE_OAUTH_CLIENT_ID`, `MEDIAMAKE_OAUTH_CLIENT_SECRET` | Optional. A client registered by hand, in place of the automatic one |
