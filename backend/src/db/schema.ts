/**
 * Database schema.
 *
 * Each `pgTable` describes a PostgreSQL table. From this file,
 * `npm run db:generate` writes the SQL (CREATE TABLE...) into the `drizzle/` folder
 * and `npm run db:migrate` runs it against the database.
 *
 * The full design, with the reasoning behind each decision, lives in the
 * "Investment dashboard data model" document.
 */
import {
  char,
  date,
  integer,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  unique,
} from 'drizzle-orm/pg-core';

// ---------------------------------------------------------------------------
// Enumerated types
// PostgreSQL has real enums: the database rejects any value that is not in
// the list, and Drizzle turns the list into a TypeScript type.
// ---------------------------------------------------------------------------

export const brokerEnum = pgEnum('broker', ['myinvestor', 'revolut', 'other']);

export const memberRoleEnum = pgEnum('member_role', ['owner', 'viewer']);

/** What kind of product it is (the "vehicle"). */
export const assetTypeEnum = pgEnum('asset_type', ['stock', 'etf', 'fund', 'crypto']);

/** What the product holds. A gold ETF is type=etf but asset_class=gold. */
export const assetClassEnum = pgEnum('asset_class', ['equity', 'bond', 'gold', 'silver', 'crypto', 'cash']);

export const transactionTypeEnum = pgEnum('transaction_type', [
  'opening', // starting position (e.g. loaded from a screenshot)
  'buy',
  'sell',
  'dividend',
  'interest',
]);

/** Where each transaction came from. */
export const transactionSourceEnum = pgEnum('transaction_source', [
  'screenshot',
  'myinvestor_pdf',
  'revolut_csv',
  'manual',
  'estimated', // dividend estimated by the app; replaced when the real one arrives
]);

// ---------------------------------------------------------------------------
// Precision for money values
// NUMERIC stores exact decimals (no 0.30000000000000004).
// 20 digits in total, 8 of them decimals: enough for bitcoin (0.00012345)
// and for fund units.
// Drizzle returns them as strings ("154.35") so JavaScript loses no precision.
// ---------------------------------------------------------------------------
const money = (name: string) => numeric(name, { precision: 20, scale: 8 });

// ---------------------------------------------------------------------------
// Users and accounts
// ---------------------------------------------------------------------------

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(), // never the plain-text password
  name: text('name').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const accounts = pgTable('accounts', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(), // "MyInvestor joint"
  broker: brokerEnum('broker').notNull(), // decides which importer to use
  baseCurrency: char('base_currency', { length: 3 }).notNull().default('EUR'),
  // Date of the starting position: the importer ignores earlier movements
  // so it does not double count what the screenshot already includes.
  openingDate: date('opening_date'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Many-to-many join table: an account can have several people
 * (a joint account) and a person can have several accounts.
 */
export const accountMembers = pgTable(
  'account_members',
  {
    accountId: integer('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: memberRoleEnum('role').notNull().default('owner'),
  },
  (t) => [primaryKey({ columns: [t.accountId, t.userId] })],
);

// ---------------------------------------------------------------------------
// Assets and transactions
// ---------------------------------------------------------------------------

/** Catalog shared by all users: Amazon exists only once. */
export const assets = pgTable(
  'assets',
  {
    id: serial('id').primaryKey(),
    type: assetTypeEnum('type').notNull(),
    assetClass: assetClassEnum('asset_class').notNull(),
    name: text('name').notNull(),
    ticker: text('ticker'), // AMZN (stocks, ETFs, crypto)
    exchange: text('exchange'), // NDQ, NYS, LSE...
    isin: text('isin').unique(), // IE00BYX5P602 (funds)
    currency: char('currency', { length: 3 }).notNull(), // currency it is quoted in
  },
  (t) => [unique('assets_ticker_exchange_unique').on(t.ticker, t.exchange)],
);

/** Every movement. A purchase made in three lots is three rows. */
export const transactions = pgTable('transactions', {
  id: serial('id').primaryKey(),
  accountId: integer('account_id')
    .notNull()
    .references(() => accounts.id, { onDelete: 'cascade' }),
  // Empty for movements not tied to an asset (account interest).
  assetId: integer('asset_id').references(() => assets.id),
  type: transactionTypeEnum('type').notNull(),
  date: date('date').notNull(),
  quantity: money('quantity'), // shares or fund units
  price: money('price'), // price per share, in "currency"
  fees: money('fees').notNull().default('0'),
  amount: money('amount'), // total amount (dividends, interest, or the charge for a purchase)
  taxWithheld: money('tax_withheld'), // tax withheld at source
  currency: char('currency', { length: 3 }).notNull(),
  fxRate: money('fx_rate'), // exchange rate applied by the broker, if given
  source: transactionSourceEnum('source').notNull(),
  // SHA-256 fingerprint of the transaction data: prevents importing it twice.
  fingerprint: text('fingerprint').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// Prices, exchange rates and published dividends
// ---------------------------------------------------------------------------

/** History: one closing price per asset per day. */
export const prices = pgTable(
  'prices',
  {
    assetId: integer('asset_id')
      .notNull()
      .references(() => assets.id, { onDelete: 'cascade' }),
    date: date('date').notNull(),
    close: money('close').notNull(),
    source: text('source').notNull(), // which API it came from
  },
  (t) => [primaryKey({ columns: [t.assetId, t.date] })],
);

/** "Current" price: one row per asset, overwritten (at most every 15 min). */
export const latestQuotes = pgTable('latest_quotes', {
  assetId: integer('asset_id')
    .primaryKey()
    .references(() => assets.id, { onDelete: 'cascade' }),
  price: money('price').notNull(),
  fetchedAt: timestamp('fetched_at', { withTimezone: true }).notNull(),
  source: text('source').notNull(),
});

export const fxRates = pgTable(
  'fx_rates',
  {
    date: date('date').notNull(),
    fromCurrency: char('from_currency', { length: 3 }).notNull(),
    toCurrency: char('to_currency', { length: 3 }).notNull(),
    rate: money('rate').notNull(), // 1 fromCurrency = rate toCurrency
  },
  (t) => [primaryKey({ columns: [t.date, t.fromCurrency, t.toCurrency] })],
);

/** Dividends published by each asset; used to estimate the ones received. */
export const dividendEvents = pgTable(
  'dividend_events',
  {
    assetId: integer('asset_id')
      .notNull()
      .references(() => assets.id, { onDelete: 'cascade' }),
    exDate: date('ex_date').notNull(), // paid to whoever holds shares the day before
    payDate: date('pay_date'),
    amountPerShare: money('amount_per_share').notNull(), // gross
    currency: char('currency', { length: 3 }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.assetId, t.exDate] })],
);
