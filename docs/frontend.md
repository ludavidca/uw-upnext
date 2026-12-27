# Frontend guide

The UI is the **Campus** design from `prototypes/f2-campus` (light by default, dark via the toggle).
This page covers what the foundation provides and where each view goes.

## Tokens

The CSS variables live in `src/app/globals.css`: light values on `:root`, dark ones on `:root[data-theme="dark"]`. The `@theme inline` block at the top of the same file gives them Tailwind names (Tailwind 4; there's no tailwind.config), so `bg-card text-ink shadow-2` follows the theme automatically.

| Kind | Tailwind | Variables |
|---|---|---|
| Paper and ink | `bg`, `surface`, `card`, `ink`, `ink-2`, `muted`, `faint`, `line`, `line-2`, `wash`, `wash-2`, `hover-wash`, `on-ink` | same names |
| Accent | `accent` (fills), `accent-text` (orange text, AA), `accent-soft`, `accent-line`, `accent-hover`, `on-accent`, `now`, `now-text` | same |
| Stickers | `yellow`, `pink`, `sky`, `mint`, `lime`, `peri`, `sky-soft`, `pink-soft`, `yellow-soft`, `on-sticker` (navy text on stickers, both themes) | same |
| Edges and focus | `edge`, `edge-press` (soft orange outlines), `focus` (focus ring) | same, plus `--warm-shadow` and `--ring-c` (the sticker rim) |
| Radius | `rounded-r` 16px, `rounded-lg` 22px, `rounded-card` 24px, `rounded-sticker` 26px | `--r`, `--r-lg` |
| Shadow | `shadow-1`, `shadow-2`, `shadow-sticker`, `shadow-side` | `--shadow-1`, `--shadow-2`, `--sticker`, `--shadow-side` |
| Type | `font-sans` (Nunito, body), `font-display` (Unbounded, headings) | `--sans`, `--display` |
| Layout | `desk:` = 900px and up (the only breakpoint), `h-nav`, `h-topbar`; `dark:` keys on `data-theme` | `--nav-h`, `--topbar-h` |

Shared classes in `globals.css` (`@layer components`) are below. Use them rather than restyling these per view.
- `.display`: the heading face.
- `.sticker` and `.sticker-accent`: tilted label stickers ("Featured", "Tonight").
- `.sticker-card`, `.pill`.
- `.btn`, `.btn-primary`, `.btn-quiet`.
- `.chip`, with `data-cat="Tech|Music|…|tonight|weekend"` for its colour and `aria-pressed` to fill it.
- `.link-u` (orange-underlined link), `.kbd`, `.ico`, `.ico-sm`, `.tabular`.

## Shell (`src/app/components/shell/`)

`src/app/layout.tsx` renders the shell around every page: `EventsProvider`, then `TopBar`, `<main class="app-main">`, `BottomNav` and `EventPanelSlot`.

- `TopBar` holds:
  - `Logo` (the U·W mark plus "Upnext");
  - the Home and Calendar tabs;
  - `SearchBox`, which submits to `/search?q=`. Pressing `/` or Cmd/Ctrl-K focuses it; on phones they open `/search`;
  - `TopDate` (phone only);
  - `ThemeToggle`.
- `BottomNav` is the phone-only floating nav (Home, Calendar, Search) with the sliding pill.
- `ThemeScript` is an inline, no-flash script. It sets `data-theme` from `localStorage['upnext-theme']`, or from the system setting when nothing is stored, and updates `theme-color`. `ThemeToggle` persists the choice and sets `aria-pressed`.
- `EventPanelSlot` is the **only** place the event panel opens. It reads `?event=<id>` and renders `components/event/EventPanel`.
- `Icon` is the prototype's icon set. Add new icons there.

## Data layer (`src/lib/`)

```ts
import { useEvents } from "@/lib/useEvents";           // client components
const { status, events, byId, error } = useEvents();   // status: "loading" | "ready" | "error"; loads once
```

`events.ts` is framework-agnostic and re-exports `dates.ts`.

- `UpnextEvent` has these fields:
  - `id` (the IG shortcode), `title`, `description`, `categories` (e.g. "Tech");
  - `start`, `end | null`;
  - `location` ("Location not posted" when missing) and `locationMissing`;
  - `likes`, `account`, `handle` ("@account");
  - `image`, `instagramUrl`, `accountUrl`.
  WUSA rows are different: `image` is the remote WUSA photo, and `instagramUrl` is the wusa.ca page.
- `loadEvents()` and `normalizeEvents(raw)` return `{ events, byId, anchorMonday, shiftDays }`.
- Queries:
  - `dayEvents(events, day)`;
  - `tonight(events)`;
  - `featured(events)`: the top 4 by likes that are still ahead in the next 7 days;
  - `homeGroups(events)`: Tonight, Tomorrow and This weekend, falling back to "Early next week" or "Later this week". Each group has `title`, `sub`, `days`, `events` and `isToday`;
  - `endOf`, `isPast`, `isNow`.
- Dates (`dates.ts`):
  - `TODAY`, `NOW`;
  - `sameDay`, `addDays`, `mondayOf`, `weekOf(d)`, `monthGrid(d)`;
  - `dateKey` and `fromDateKey`;
  - formatters: `time12`, `timeRange`, `shortDay`, `longDay`, `monthDay`, `dayRange`.
- `search.ts` provides `searchEvents(events, q)`. Every word must start a word somewhere in the event. Matching ignores case and accents, and title matches come first, then the soonest events. It also exports `queryWords(q)` for highlighting.
- `routes.ts` provides `calendarHref({ view, date })`, `parseCalendarParams(params)`, `searchHref(q)` and `eventHref(pathname, params, id)`.

### The date rule

Every `Date` is wall-clock Waterloo time: its local fields read as America/Toronto. The source events are from 2024.

1. `anchorMonday` is the Monday-start week with the most events (currently Feb 5, 2024).
2. Every event moves by the same number of whole weeks, so that week becomes this week. Weekdays and times are preserved.
3. `NOW` is today at 4:40 PM, a frozen demo clock, so Tonight always has something ahead.

Other normalisation:
- An end that's missing, isn't after the start, or is more than 24 hours after it becomes `null`. Show the start only.
- Duplicate posts (collabs) collapse by shortcode. The kept entry is the one whose account isn't @-tagged in its own caption, otherwise the first.
- Reposts (same account, start and title) are display-only: views pass `events` through `withoutReposts()` (Home, Calendar, Search, club pages).
- Descriptions render through `withoutOldDates()` (`src/lib/descriptions.ts`), which drops original-year phrases like "on Feb 13th" (keeping a weekday: "on Tuesday").
- Rows with an unparseable start are dropped.

## Where phase 2 goes

Each worker owns one folder. Pages only import from these folders.

| Worker | Owns | Renders into |
|---|---|---|
| 2a Home | `src/app/components/home/` | `src/app/page.tsx` |
| 2b Calendar | `src/app/components/calendar/` | `src/app/calendar/page.tsx` |
| 2c Event panel, club view, search | `src/app/components/event/` (replace the `EventPanel` stub, keep its props) and `src/app/components/search/` | `src/app/search/page.tsx`. The panel is already mounted by `EventPanelSlot`. |

Rules:
- Open an event by linking to `eventHref(pathname, params, id)`. Never mount a panel yourself.
- Put shared additions (a new token, an icon, a date helper) in the shell, `globals.css` or `src/lib/`, in small separate commits, so that parallel PRs don't conflict.

## Motion

- **Load intro** (`shell/Intro.tsx`). It runs once per session, takes about 1 s, and any tap or key skips it. It is off under reduced motion. `IntroScript` decides before first paint, so it never flashes. The page renders underneath, so LCP isn't held back. Add `?intro` to force it and `?intro=0` to skip it.
- **Shared-element hero** (`shell/heroMorph.tsx`). The image of the card or row you clicked morphs into the panel hero through React `<ViewTransition name="evp-hero">`. Closing reverses it with the `evp-close` transition type. Image sources use `<HeroAnchor>`. The panel's view transitions must stay direct children of a fragment: a new host element around them stops `enter` and `exit` from firing.
- **Page steps.** Home, Calendar and Search slide in nav order (`pageTypes` in `src/lib/routes.ts`). The old page is gone before the new one fades in, so old and new text never overlap; calendar steps hand over the same way. On phones the bottom nav gets its own layer during these steps, so page text never shows through it.
- **Pace.** `--vt` in `globals.css` (currently 4) multiplies every view-transition duration and delay: the hero, the panel and sheet, page steps and calendar steps. `EventPanelSlot` reads it for the close delay. The load intro, hovers, presses, shimmer and image fades don't use it, and reduced motion keeps its own short fades.
