# Memora

A personal assistant app for Android that keeps your money, reminders, meals and vehicles in one place. Built with Next.js and packaged as a native Android app with Capacitor. All data stays on the device, stored in SQLite: no account, no server, works offline.

## Features

**Dashboard**
- Total income and expenses, plus your top spending category
- Pie chart of expenses by category
- Calendar of reminders, with daily completion status

**Transactions**
- Add, edit and delete income and expenses
- Categories, notes and dates
- Live balance in the top bar, worked out from your opening balance

**Reminders**
- One-time or recurring: daily, specific weekdays, monthly or yearly
- Types (general, birthday, payment) and priorities
- Native local notifications, with a lead time you choose (at due time, 5 min, 15 min, 30 min or 1 hour before)
- Recurring reminders are completed per day, so finishing today's doesn't affect tomorrow's
- Reminders more than a month away move to an "Upcoming" section

**Meal log**
- Log meals as breakfast, lunch, dinner or snack, with optional time, calories and notes
- Week strip to move between days, with a dot on days that have entries
- Calorie totals for each meal and for the day

**Garage**
- Add your vehicles: type, registration number, make and model, year, fuel and odometer
- Track documents (insurance, PUC, RC, fitness, road tax, permit, licence and more) with expiry status: valid, expiring within 30 days, or expired
- Optional renewal reminders (on the day, or 7, 15 or 30 days before) that show up in Reminders with a notification
- Service history with cost, odometer, workshop and next due date. It can remind you about the next service and log the cost as an expense in Money
- Save useful links (insurer portal, DigiLocker, owner's manual). They open in the browser, and only http(s) addresses are accepted
- A "Needs attention" list on the Garage screen and on Home

**Profile**
- Name, photo (resized on the device), currency and opening balance

## Tech stack

| Layer | Tools |
|---|---|
| UI | Next.js 16 (App Router, static export), React 19, TypeScript, Tailwind CSS 4 |
| Charts and icons | Recharts, Lucide |
| Native shell | Capacitor 8 (Android) |
| Storage | SQLite via `@capacitor-community/sqlite` (native); `jeep-sqlite` + `sql.js` on the web, stored in IndexedDB |
| Notifications | `@capacitor/local-notifications` (native); Web Notifications API in the browser |
| Dates | Day.js |

## Architecture

```
src/
├── app/
│   ├── layout.tsx            # Root layout + FinanceProvider
│   └── root/                 # One folder per tab
│       ├── home/             # Dashboard + reminder calendar
│       ├── transaction/
│       ├── reminder/
│       ├── food/             # Meal log
│       ├── garage/           # Vehicles list + vehicle/?id= detail page
│       └── profile/
├── components/               # Shared UI (Modal, Input, Select, nav bars, ...)
├── context/financeContext.tsx  # User + transactions + derived balance
├── lib/
│   ├── db.ts                 # SQLite connection, schema and migrations
│   └── notifications.ts      # Native + web notification scheduling
└── services/                 # Data layer: one module per table
    ├── transaction.ts
    ├── reminder.ts
    ├── meal.ts
    ├── garage.ts             # Vehicles, documents, services, links, alerts
    ├── user.ts
    └── dashboard.ts          # Aggregations for the home screen
```

- **Static export, no backend.** `next.config.ts` sets `output: "export"`. Capacitor bundles the generated `out/` folder into the APK, so every screen is a client component that talks to SQLite directly through the `services/` layer.
- **One storage API on both platforms.** On Android the SQLite plugin uses the native database. In the browser, `db.ts` starts `jeep-sqlite` and saves to IndexedDB after each write (`persist()`).
- **Migrations without losing data.** `CREATE TABLE IF NOT EXISTS` doesn't change existing tables, so `db.ts` adds missing columns with `ALTER TABLE` and renames old tables (for example `tasks` → `reminders`). Existing installs upgrade in place.
- **Detail pages use query strings.** Vehicles exist only on the device, so there are no paths to pre-render for a `[id]` route. The detail page is `/root/garage/vehicle?id=…` and reads the id with `useSearchParams` inside a `Suspense` boundary.
- **PWA.** `src/app/manifest.ts` produces the web manifest. `scripts/generate-sw.mjs` runs after `next build` and writes a service worker whose cache name is a hash of the build: pages are network-first with a cache fallback, `/_next/static` is cache-first, and everything else is served from cache and refreshed in the background. It isn't registered inside the Android app, where Capacitor already serves files from the APK.
- **Notifications by recurrence type.** On Android, recurring reminders use repeating OS schedules (`on: { weekday, hour, minute }` and so on). In the browser they use `setTimeout`, re-armed after each one fires and again when the page reloads.

## Getting started

Prerequisites: Node.js 20+, plus Android Studio and JDK 17+ for the Android build.

```bash
npm install
npm run dev          # http://localhost:3000 (data is saved in the browser's IndexedDB)
```

### Install as a web app (PWA)

`npm run build` also writes `out/sw.js`, a service worker that caches every built file, so the installed app opens and works with no internet. Host the `out/` folder on any HTTPS static host (Vercel, Netlify, GitHub Pages, Cloudflare Pages), open it in Chrome or Edge, and use **Install** on the Profile screen or the browser menu. On iPhone, use Safari: Share → Add to Home Screen.

- Data installed in the browser stays in that browser (IndexedDB). It is separate from the Android app's data.
- In the browser, reminder notifications only fire while Memora is open. The Android app uses real scheduled notifications.

### Build the Android app

```bash
npm run cap:build    # next build -> out/, then npx cap sync
npx cap open android # open in Android Studio, then Run
```

### Other scripts

```bash
npm run lint
npm run build        # static export to out/
```

## Roadmap ideas

- Monthly budgets and alerts for each category
- Export and import data (JSON or CSV) for backups
- Filters and search on the transaction list
- Meal templates for things you eat often
