import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { and, asc, desc, eq, gte, ilike, lte, or, sql } from 'drizzle-orm';
import { APP_CONFIG } from './src/config/appConfig.ts';
import { ensureMarketDataSeeded, runDailyEodSync } from './src/data/syncJob.ts';
import { db } from './src/db/index.ts';
import { marketMetadata, stockPrices, stocks, watchlistItems } from './src/db/schema.ts';
import { getOrCreateUser } from './src/db/users.ts';
import { type AuthRequest, requireAuth } from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

// Basic security headers without breaking iframe embedding
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/metadata', async (_req, res) => {
  try {
    await ensureMarketDataSeeded();
    const rows = await db.select().from(marketMetadata).where(eq(marketMetadata.id, 1)).limit(1);
    const inRangeRes = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(stocks)
      .where(
        and(
          gte(stocks.latestClose, APP_CONFIG.defaultMinPrice),
          lte(stocks.latestClose, APP_CONFIG.defaultMaxPrice),
        ),
      );

    const meta = rows[0];
    res.json({
      asOfDate: meta?.asOfDate ?? new Date().toISOString().slice(0, 10),
      dataSource: meta?.dataSource ?? 'sample',
      lastSyncedAt: meta?.lastSyncedAt ? meta.lastSyncedAt.toISOString() : new Date().toISOString(),
      stockCount: meta?.stockCount ?? 0,
      inDefaultRangeCount: inRangeRes[0]?.count ?? 0,
    });
  } catch (error) {
    console.error('Error in GET /api/metadata:', error);
    res.status(500).json({ error: 'Unable to load market metadata right now.' });
  }
});

app.get('/api/stocks', async (req, res) => {
  try {
    await ensureMarketDataSeeded();

    const minPrice = Number.isFinite(Number(req.query.minPrice))
      ? Math.max(0, Number(req.query.minPrice))
      : APP_CONFIG.defaultMinPrice;
    const maxPrice = Number.isFinite(Number(req.query.maxPrice))
      ? Math.max(minPrice, Number(req.query.maxPrice))
      : APP_CONFIG.defaultMaxPrice;

    const sector = typeof req.query.sector === 'string' ? req.query.sector.trim() : '';
    const riskLevel = typeof req.query.riskLevel === 'string' ? req.query.riskLevel.trim() : '';
    const sizeCategory =
      typeof req.query.sizeCategory === 'string' ? req.query.sizeCategory.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'name_asc';

    const page = Math.max(1, Number(req.query.page) || 1);
    const limitParam = req.query.limit === 'all' ? 500 : Math.min(200, Math.max(1, Number(req.query.limit) || 12));

    const conditions = [
      gte(stocks.latestClose, minPrice),
      lte(stocks.latestClose, maxPrice),
    ];

    if (sector && sector !== 'All') {
      conditions.push(eq(stocks.sector, sector));
    }
    if (riskLevel && riskLevel !== 'All') {
      conditions.push(eq(stocks.riskLevel, riskLevel));
    }
    if (sizeCategory && sizeCategory !== 'All') {
      conditions.push(eq(stocks.sizeCategory, sizeCategory));
    }
    if (q) {
      const pattern = `%${q}%`;
      const searchCond = or(ilike(stocks.name, pattern), ilike(stocks.symbol, pattern));
      if (searchCond) conditions.push(searchCond);
    }

    const whereClause = and(...conditions);

    let orderByClause = [asc(stocks.name)];
    if (sort === 'price_asc') {
      orderByClause = [asc(stocks.latestClose), asc(stocks.name)];
    } else if (sort === 'price_desc') {
      orderByClause = [desc(stocks.latestClose), asc(stocks.name)];
    } else if (sort === 'risk_asc') {
      orderByClause = [asc(stocks.riskScore), asc(stocks.name)];
    }

    const [rows, countRows, sectorRows, metaRows] = await Promise.all([
      db
        .select()
        .from(stocks)
        .where(whereClause)
        .orderBy(...orderByClause)
        .limit(limitParam)
        .offset((page - 1) * limitParam),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(stocks)
        .where(whereClause),
      db.selectDistinct({ sector: stocks.sector }).from(stocks).orderBy(asc(stocks.sector)),
      db.select().from(marketMetadata).where(eq(marketMetadata.id, 1)).limit(1),
    ]);

    res.json({
      stocks: rows,
      total: countRows[0]?.count ?? 0,
      page,
      limit: limitParam,
      sectors: sectorRows.map((s) => s.sector),
      metadata: metaRows[0] ?? null,
    });
  } catch (error) {
    console.error('Error in GET /api/stocks:', error);
    res.status(500).json({ error: 'Unable to fetch stocks right now. Please retry.' });
  }
});

app.get('/api/stocks/:symbol', async (req, res) => {
  try {
    await ensureMarketDataSeeded();
    const symbol = String(req.params.symbol || '').trim().toUpperCase();
    if (!symbol || !/^[A-Z0-9&-]{1,20}$/.test(symbol)) {
      return res.status(400).json({ error: 'Invalid NSE stock symbol.' });
    }

    const [stockRows, priceRows, metaRows] = await Promise.all([
      db.select().from(stocks).where(eq(stocks.symbol, symbol)).limit(1),
      db
        .select()
        .from(stockPrices)
        .where(eq(stockPrices.symbol, symbol))
        .orderBy(asc(stockPrices.tradeDate)),
      db.select().from(marketMetadata).where(eq(marketMetadata.id, 1)).limit(1),
    ]);

    if (stockRows.length === 0) {
      return res.status(404).json({ error: `Stock ${symbol} not found in the NIFTY 500 dataset.` });
    }

    res.json({
      summary: stockRows[0],
      history: priceRows,
      metadata: metaRows[0] ?? null,
    });
  } catch (error) {
    console.error('Error in GET /api/stocks/:symbol:', error);
    res.status(500).json({ error: 'Unable to load stock details right now.' });
  }
});

app.get('/api/watchlist', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureMarketDataSeeded();
    const user = await getOrCreateUser(
      req.user!.uid,
      req.user!.email || '',
      req.user!.name || null,
    );

    const rows = await db
      .select({
        id: watchlistItems.id,
        symbol: watchlistItems.symbol,
        addedPrice: watchlistItems.addedPrice,
        addedDate: watchlistItems.addedDate,
        createdAt: watchlistItems.createdAt,
        stock: stocks,
      })
      .from(watchlistItems)
      .innerJoin(stocks, eq(watchlistItems.symbol, stocks.symbol))
      .where(eq(watchlistItems.userId, user.id))
      .orderBy(desc(watchlistItems.createdAt));

    res.json({ items: rows });
  } catch (error) {
    console.error('Error in GET /api/watchlist:', error);
    res.status(500).json({ error: 'Unable to load your watchlist right now.' });
  }
});

app.post('/api/watchlist', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureMarketDataSeeded();
    const symbol = String(req.body?.symbol || '').trim().toUpperCase();
    if (!symbol || !/^[A-Z0-9&-]{1,20}$/.test(symbol)) {
      return res.status(400).json({ error: 'Invalid stock symbol.' });
    }

    const stockRows = await db.select().from(stocks).where(eq(stocks.symbol, symbol)).limit(1);
    if (stockRows.length === 0) {
      return res.status(404).json({ error: 'Stock not found.' });
    }

    const user = await getOrCreateUser(
      req.user!.uid,
      req.user!.email || '',
      req.user!.name || null,
    );
    const stock = stockRows[0];

    const inserted = await db
      .insert(watchlistItems)
      .values({
        userId: user.id,
        symbol: stock.symbol,
        addedPrice: stock.latestClose,
        addedDate: stock.asOfDate,
      })
      .onConflictDoNothing({
        target: [watchlistItems.userId, watchlistItems.symbol],
      })
      .returning();

    res.status(201).json({
      saved: true,
      item: inserted[0] ?? null,
    });
  } catch (error) {
    console.error('Error in POST /api/watchlist:', error);
    res.status(500).json({ error: 'Unable to save stock to your watchlist.' });
  }
});

app.delete('/api/watchlist/:symbol', requireAuth, async (req: AuthRequest, res) => {
  try {
    const symbol = String(req.params.symbol || '').trim().toUpperCase();
    if (!symbol || !/^[A-Z0-9&-]{1,20}$/.test(symbol)) {
      return res.status(400).json({ error: 'Invalid stock symbol.' });
    }

    const user = await getOrCreateUser(
      req.user!.uid,
      req.user!.email || '',
      req.user!.name || null,
    );

    await db
      .delete(watchlistItems)
      .where(and(eq(watchlistItems.userId, user.id), eq(watchlistItems.symbol, symbol)));

    res.json({ removed: true, symbol });
  } catch (error) {
    console.error('Error in DELETE /api/watchlist/:symbol:', error);
    res.status(500).json({ error: 'Unable to remove stock from your watchlist.' });
  }
});

app.post('/api/jobs/sync-eod', async (req, res) => {
  const cronSecret = process.env.CRON_SECRET;
  const providedSecret = req.headers['x-cron-secret'];

  if (cronSecret && providedSecret === cronSecret) {
    // Valid scheduled job secret
  } else {
    // Fallback to Firebase Auth verification for manual admin/user refresh
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required to trigger EOD sync.' });
    }
    try {
      const { adminAuth } = await import('./src/lib/firebase-admin.ts');
      await adminAuth.verifyIdToken(authHeader.split('Bearer ')[1]);
    } catch {
      return res.status(401).json({ error: 'Invalid authentication token.' });
    }
  }

  try {
    const mode = req.body?.mode === 'sample' ? 'sample' : 'live';
    const metadata = await runDailyEodSync(mode);
    res.json({ ok: true, metadata });
  } catch (error) {
    console.error('Error in POST /api/jobs/sync-eod:', error);
    res.status(500).json({ error: 'EOD sync job failed.' });
  }
});

// Daily EOD Scheduler (Mon-Fri after 6:35 PM IST)
let lastScheduledRunDate = '';
function startIstEodScheduler() {
  setInterval(async () => {
    try {
      const now = new Date();
      const istString = now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
      const istDate = new Date(istString);
      const dayOfWeek = istDate.getDay(); // 1-5 = Mon-Fri
      const hour = istDate.getHours();
      const minute = istDate.getMinutes();
      const dateKey = `${istDate.getFullYear()}-${String(istDate.getMonth() + 1).padStart(2, '0')}-${String(istDate.getDate()).padStart(2, '0')}`;

      const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
      const isAfterScheduleTime =
        hour > APP_CONFIG.dailyScheduleIstHour ||
        (hour === APP_CONFIG.dailyScheduleIstHour && minute >= APP_CONFIG.dailyScheduleIstMinute);

      if (isWeekday && isAfterScheduleTime && lastScheduledRunDate !== dateKey) {
        lastScheduledRunDate = dateKey;
        console.log(`[PehleShare Scheduler] Running daily EOD sync for ${dateKey} (IST)...`);
        await runDailyEodSync('live');
      }
    } catch (err) {
      console.error('[PehleShare Scheduler] Error:', err);
    }
  }, 15 * 60 * 1000);
}

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PehleShare server running on http://0.0.0.0:${PORT}`);
    startIstEodScheduler();
  });
}

startServer().catch((err) => {
  console.error('Failed to start PehleShare server:', err);
  process.exit(1);
});
