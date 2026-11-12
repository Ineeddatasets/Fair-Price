# Fair Price

Crowd-reported typical prices for everyday things in Metro Manila, plus a quote checker that tells you whether a quote is low, normal or high and what to counter with.

Two parts:

- **`mobile/`** is the product: an Expo (React Native) app for iOS and Android. It works offline.
- **The root** is a Next.js project. It is the app's backend (API and database) and also hosts the website and landing page.

## Run it

Backend first:

```bash
npm install
npm run db:push    # create tables in data/fairprice.db
npm run db:seed    # load sample Metro Manila prices (db:reset to reseed)
npm run dev        # http://localhost:3000
```

Then the app, in a second terminal:

```bash
cd mobile
npm install --legacy-peer-deps
npx expo start
```

Install **Expo Go** on your phone (App Store or Play Store) and scan the QR code. Your phone and computer must be on the same Wi-Fi. The app finds the backend on your computer automatically. If Windows Firewall asks about Node.js, allow it on private networks.

`npm test` runs the pricing unit tests. In `mobile/`, run `npx tsc --noEmit` and `npx expo lint`.

## Turn on the AI assistant and photo scanning

Both run on Claude (`claude-opus-5-5`) through the backend, so the key never ships inside the app.

1. Get a key at https://console.anthropic.com.
2. Copy `.env.example` to `.env.local` in the project root and paste the key after `ANTHROPIC_API_KEY=`.
3. Restart the backend.

Without a key, both features run in a clearly labelled **demo mode**. The assistant still answers price questions straight from the data (in any of the 5 languages' keywords, reply in English), and scanning shows a sample result. Settings shows which mode the server is in.

What the AI does:

- **Ask tab:** chat in any language. Claude looks prices up with three tools (`search_prices`, `get_price_range`, `check_quote`) that read Fair Price data, so it never invents a price. It also translates phrases into Filipino with a pronunciation guide.
- **Scan:** photo of a menu, price list or written quote. Claude reads and translates every line, matches items to categories, and the server checks each price against the data.
- Requests use `fallbacks: "default"` (beta `server-side-fallback-2026-07-01`), so a declined request is retried on Anthropic's recommended fallback model instead of failing.
- Each device is limited to 30 questions and 15 scans per hour (`src/server/limit.ts`) to cap cost.

## Languages and currency

The app is translated into English, Korean, Japanese, Simplified Chinese and Spanish (`mobile/src/i18n/`), including category names, units and detail options. It picks the phone's language on first launch. Visitors can show every price in a second currency too; rates come from `/api/rates` (live, cached for 6 hours, with an approximate fallback) and are cached on the phone for offline use.

## How the app works offline

On launch the app downloads `/api/snapshot`, which is every live price (about 75 KB), and keeps it on the phone. Search, ranges and quote checks are computed on the device with the same `src/lib/pricing.ts` and `src/lib/search.ts` the server uses, so results match exactly. Prices added without signal wait in a queue and are sent the next time the app reaches the server. The header shows "Offline" or "N waiting" when that happens.

## Where things live

| Path | What |
|---|---|
| `mobile/src/app/(tabs)/` | Search, Check, Ask (AI), Add tabs |
| `mobile/src/app/welcome.tsx` | First-launch welcome: language, visitor or local, currency |
| `mobile/src/app/scan.tsx`, `settings.tsx` | Photo scanning, settings |
| `mobile/src/i18n/` | Translations (`en.ts` is the source of truth; others must match it) |
| `src/server/ai.ts` | Claude assistant (tool loop), photo scanning, demo mode |
| `src/lib/i18nCatalog.ts` | Category names in each language (shared by app and server) |
| `mobile/src/app/p/[slug].tsx` | Category detail |
| `mobile/src/data/` | Snapshot cache, offline queue, on-device stats, nearest-area lookup |
| `mobile/src/components/RangeStrip.tsx` | The dot-plot range visual |
| `mobile/src/theme/theme.tsx` | Colours, fonts, radii (light and dark) |
| `src/lib/pricing.ts` | Range math, outlier filter, verdicts, counter-offers, hold rule (shared) |
| `src/lib/search.ts` | Category search (shared) |
| `src/app/api/` | `snapshot`, `reports`, `check`, `search`, `categories/[slug]` |
| `src/server/queries.ts` | Database queries and rate limits |
| `src/db/catalog.ts` | Categories, tags and areas (edit here to add a category) |
| `src/app/page.tsx` | Website landing page |

## Rules the data follows

- A range shows only after 5 reports with the same details.
- Reports outside 1.5 x IQR are left out of the range. New reports outside 3 x IQR are stored as `held`.
- One device: 1 report per category per 10 minutes, 10 per hour. The app sends an anonymous install id; the website uses a cookie.
- Seed rows are flagged `is_seed` so they can be removed once real data arrives.

## Shipping to the stores

1. Deploy the backend (for example Vercel) with a hosted database: swap SQLite for Postgres in `src/db/client.ts` and `drizzle.config.ts`.
2. Set `EXPO_PUBLIC_API_URL` to the deployed URL for the app builds.
3. Build and submit with EAS: `npx eas-cli@latest build --platform all`, then `npx eas-cli@latest submit`. No Mac needed. You need an Apple Developer account ($99/year) and a Google Play account ($25 once).
4. Replace the picsum placeholders on the landing page with real Metro Manila photos (see the TODO in `src/app/page.tsx`).
