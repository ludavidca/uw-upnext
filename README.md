# UW Upnext

What's on at the University of Waterloo tonight, tomorrow and this weekend: club events from Instagram, in one calendar.

UW Upnext started as a hackathon project. The team scraped club posts from Instagram and WUSA and turned them into events. This repo is now a frontend reskin over that original scraped data: a Home feed, a Day / Week / Month calendar, exact-text search, club pages, and an event panel that links back to each post.

Live at [uwupnext.com](https://uwupnext.com).

| Desktop, light | Desktop, dark |
|---|---|
| ![Home on desktop, light theme](docs/screenshots/desktop-light.png) | ![An event open over the week calendar, dark theme](docs/screenshots/desktop-dark.png) |

| Phone, light | Phone, dark |
|---|---|
| ![Home on a phone, light theme](docs/screenshots/phone-light.png) | ![An event sheet on a phone, dark theme](docs/screenshots/phone-dark.png) |

## Stack

- Next.js 16 (App Router), React 19 and TypeScript.
- Tailwind CSS 4, with design tokens as CSS variables. There's a light and a dark theme.
- React `<ViewTransition>` handles page steps and the shared-element event hero.
- Fonts are Unbounded and Nunito, through `next/font`.
- Deployed on Vercel.

## Run it

Use Node 26 (see `engines` in package.json).

```bash
npm ci
npm run dev        # http://localhost:3000
npm run build      # production build; `npm run lint` and `npx tsc --noEmit` should pass too
```

There's nothing to configure. The site reads `public/events.json` and the posters in `public/InstagramImages/`.

## Notes

- **Data.** Every event is a real scraped post. The scrape is from early 2024, so the app re-anchors the dates: it shifts every event by whole weeks so that the busiest week lands on the current week. Weekdays and times stay the same, and the demo clock is frozen at 4:40 PM today so "Tonight" always has something on. Nothing is invented: there are no prices, ratings or club bios.
- **Search.** Search is exact text. Every word you type has to start a word in the title, description, location, club handle or categories. Accents and case don't matter. The original vector search (Together embeddings over MongoDB) is retired. Its API route, `src/app/api/vectorEvents`, is kept but unused.
- **More detail.** `docs/frontend.md` covers the tokens, the shell, the data layer and the date rule.
