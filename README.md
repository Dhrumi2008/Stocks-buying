# PehleShare

**PehleShare** is a mobile-first educational stock exploration web app designed for Indian first-time investors and college students. It helps learners explore established **NSE NIFTY 500** stocks priced between **₹100 and ₹2,000**, calculate the **true cost** including government taxes and Depository Participant (DP) fees, and understand risk levels in plain English.

> **Educational Disclaimer:** PehleShare is an educational tool. Risk levels are based on past data and are not investment advice, recommendations, or predictions. We are not a SEBI-registered investment adviser or research analyst.

---

## Project Structure

```
src/
├── config/
│   ├── appConfig.ts         # Default price range (₹100–₹2,000), index URLs, schedule, disclaimer
│   ├── chargesConfig.ts     # All STT, NSE exchange, SEBI, Stamp Duty, GST, DP & broker presets
│   └── riskConfig.ts        # Volatility, liquidity & company-size thresholds and band cutoffs
├── data/
│   ├── provider.ts          # Swappable MarketDataProvider TypeScript interface
│   ├── nseProvider.ts       # Live NSE index CSVs + NSE Bhavcopy ZIP + Yahoo Finance 1Y history
│   ├── sampleStocks.ts      # Fallback dataset of 90+ real NSE NIFTY 500 stocks with 1Y history
│   ├── syncJob.ts           # PostgreSQL persistence & lazy seeding helper
│   ├── runDailyJob.ts       # Standalone CLI entrypoint for the daily EOD sync job
│   └── glossary.ts          # Beginner glossary terms & Learn page articles
├── lib/
│   ├── chargesCalculator.ts # True Cost Calculator & break-even price solver
│   ├── riskEngine.ts        # 3-signal Risk Level engine & plain-English explanation builder
│   ├── formatters.ts        # Indian numbering system (1,23,456) & Rupee formatting
│   ├── firebase.ts          # Client Firebase Auth initialization
│   ├── firebase-admin.ts    # Server Firebase Admin ID token verification
│   └── __tests__/           # Vitest unit tests for riskEngine and chargesCalculator
├── db/
│   ├── schema.ts            # Drizzle PostgreSQL schema (users, stocks, stock_prices, watchlist_items, market_metadata)
│   ├── index.ts             # pg.Pool connection (Object Method)
│   ├── drizzle.config.ts    # Drizzle Kit schema configuration
│   └── users.ts             # Firebase UID upsert helper
├── components/              # Layout, StockCard, TrueCostCalculator, PriceChart, RiskBadge, TermTooltip, SignInModal
└── pages/                   # Home, Explore, BudgetMode, StockDetail, Watchlist, Learn, Methodology
server.ts                    # Express server + Vite middleware + IST Mon-Fri 6:35 PM scheduler
```

---

## Environment Variables

See `.env.example` for optional configuration:

| Variable | Description |
| --- | --- |
| `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME` | PostgreSQL connection variables (automatically injected in Cloud SQL runtime) |
| `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD` | PostgreSQL admin credentials used by Drizzle Kit schema push |
| `MARKET_DATA_PROVIDER` | `"sample"` (default fast fallback) or `"live"` (NSE Bhavcopy + Yahoo Finance) |
| `CRON_SECRET` | Optional secret header (`x-cron-secret`) for triggering `POST /api/jobs/sync-eod` externally |

---

## Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Push database schema (if connecting to a fresh PostgreSQL instance)
npm run db:push

# 3. Start full-stack dev server (Express + Vite on port 3000)
npm run dev

# 4. Run unit tests (Risk Engine & True Cost Calculator)
npm test

# 5. Typecheck & production build
npm run lint
npm run build
npm start
```

---

## Daily End-of-Day Data Job

The Express server (`server.ts`) schedules a daily check in **IST (`Asia/Kolkata`)** on **Monday–Friday after 6:35 PM IST** to run `runDailyEodSync('live')`.

You can also run the EOD sync manually via CLI or cron:

```bash
# Run daily EOD sync manually
MARKET_DATA_PROVIDER=live npm run job:eod
```

Or via HTTP trigger (with `CRON_SECRET` or an authenticated Firebase Bearer token):

```bash
curl -X POST http://localhost:3000/api/jobs/sync-eod \
  -H "x-cron-secret: $CRON_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"mode": "live"}'
```

---

## Swapping the Data Provider

All market ingestion implements the `MarketDataProvider` interface in `src/data/provider.ts`:

```ts
export interface MarketDataProvider {
  readonly providerName: string;
  readonly sourceType: 'sample' | 'live_nse';
  fetchUniverse(): Promise<UniverseConstituent[]>;
  fetchLatestBhavcopy(): Promise<Map<string, BhavcopyEntry>>;
  fetchOneYearHistory(symbol: string): Promise<PriceBar[]>;
  loadFullDataset(): Promise<{
    stocks: StockWithHistory[];
    metadata: MarketDataMetadata;
  }>;
}
```

To plug in a commercial or custom market feed (e.g. Kite Connect Historical API, Upstox, or CMOTS), implement `MarketDataProvider` in a new file under `src/data/` and return it from `createMarketDataProvider()` in `src/data/nseProvider.ts`.
