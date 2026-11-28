import { relations } from 'drizzle-orm';
import {
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const stocks = pgTable('stocks', {
  symbol: text('symbol').primaryKey(),
  name: text('name').notNull(),
  sector: text('sector').notNull(),
  sizeCategory: text('size_category').notNull(),
  indexMembership: text('index_membership').notNull(),
  about: text('about').notNull(),
  latestClose: doublePrecision('latest_close').notNull(),
  prevClose: doublePrecision('prev_close').notNull(),
  high52w: doublePrecision('high_52w').notNull(),
  low52w: doublePrecision('low_52w').notNull(),
  avgDailyVolume: doublePrecision('avg_daily_volume').notNull(),
  avgDailyValueCr: doublePrecision('avg_daily_value_cr').notNull(),
  annualizedVolatility: doublePrecision('annualized_volatility').notNull(),
  riskScore: integer('risk_score').notNull(),
  riskLevel: text('risk_level').notNull(),
  riskExplanation: text('risk_explanation').notNull(),
  sparkline30d: jsonb('sparkline_30d').$type<number[]>().notNull(),
  adjustmentNote: text('adjustment_note'),
  asOfDate: text('as_of_date').notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const stockPrices = pgTable(
  'stock_prices',
  {
    id: serial('id').primaryKey(),
    symbol: text('symbol')
      .references(() => stocks.symbol, { onDelete: 'cascade' })
      .notNull(),
    tradeDate: text('trade_date').notNull(),
    closePrice: doublePrecision('close_price').notNull(),
    adjClosePrice: doublePrecision('adj_close_price').notNull(),
    volume: doublePrecision('volume').notNull(),
    tradedValue: doublePrecision('traded_value').notNull(),
  },
  (table) => [uniqueIndex('stock_prices_symbol_date_idx').on(table.symbol, table.tradeDate)],
);

export const watchlistItems = pgTable(
  'watchlist_items',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    symbol: text('symbol')
      .references(() => stocks.symbol, { onDelete: 'cascade' })
      .notNull(),
    addedPrice: doublePrecision('added_price').notNull(),
    addedDate: text('added_date').notNull(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [uniqueIndex('watchlist_user_symbol_idx').on(table.userId, table.symbol)],
);

export const marketMetadata = pgTable('market_metadata', {
  id: integer('id').primaryKey(),
  asOfDate: text('as_of_date').notNull(),
  dataSource: text('data_source').notNull(),
  lastSyncedAt: timestamp('last_synced_at').defaultNow(),
  stockCount: integer('stock_count').notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  watchlistItems: many(watchlistItems),
}));

export const stocksRelations = relations(stocks, ({ many }) => ({
  prices: many(stockPrices),
  watchlistItems: many(watchlistItems),
}));

export const stockPricesRelations = relations(stockPrices, ({ one }) => ({
  stock: one(stocks, {
    fields: [stockPrices.symbol],
    references: [stocks.symbol],
  }),
}));

export const watchlistItemsRelations = relations(watchlistItems, ({ one }) => ({
  user: one(users, {
    fields: [watchlistItems.userId],
    references: [users.id],
  }),
  stock: one(stocks, {
    fields: [watchlistItems.symbol],
    references: [stocks.symbol],
  }),
}));
