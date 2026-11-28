import 'dotenv/config';
import { runDailyEodSync } from './syncJob.ts';

async function main() {
  const mode = process.env.MARKET_DATA_PROVIDER === 'sample' ? 'sample' : 'live';
  console.log(`[PehleShare EOD Job] Starting daily end-of-day sync (mode: ${mode})...`);
  const meta = await runDailyEodSync(mode);
  console.log(
    `[PehleShare EOD Job] Completed. Source=${meta.dataSource}, AsOf=${meta.asOfDate}, Stocks=${meta.stockCount}`,
  );
  process.exit(0);
}

main().catch((err) => {
  console.error('[PehleShare EOD Job] Failed:', err);
  process.exit(1);
});
