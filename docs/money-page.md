# Money page (`/money`)

P7 "Money & markets". Server-rendered; only the converter is a client component (`src/components/public/CurrencyConverter.tsx`).

## Data
| Block | Source |
|---|---|
| Markets today | Yahoo Finance public chart endpoint (keyless, unofficial), `src/lib/markets.ts` `getMarkets()`, cached 5 min. Symbols in `src/content/money.ts` `MARKETS` (S&P 500, Nasdaq, Dow, Brent, gold, Bitcoin, USD/LKR). Delayed quotes. |
| Currency converter | `open.er-api.com` mid-market rates (USD base, any pair via USD), `getRates()`, cached 1 h. Currencies in `CURRENCIES`. |
| Trending in money, sidebar "Most searched" | Google Trends RSS via `getCountryTrends()`, filtered by keyword to money topics (`src/lib/money-trends.ts`). Heuristic: expect the odd false hit. |
| Latest money news | Public articles API, category `business`, then the other stories behind today's money searches. Every headline opens `/news/{slug}`. |

Each block hides itself (or shows a short notice) when its feed is down; nothing throws. The design's "Money explained" row is not built (no explainer content source yet).

## Notes
- Design is Sri Lanka-centred (CSE ASPI, LKR, Sri Lanka trends). This site is the US edition, so markets are US-led and the converter defaults to USD to LKR. CSE ASPI has no free feed.
- Nav "Money" points to `/money`; `/category/money` still lists money articles.
- Market data is not advice; the disclaimer line stays on the page.
