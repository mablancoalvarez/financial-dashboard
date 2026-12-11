/**
 * Esquema de la base de datos.
 *
 * Cada `pgTable` describe una tabla de PostgreSQL. A partir de este archivo,
 * `npm run db:generate` escribe el SQL (CREATE TABLE...) en la carpeta `drizzle/`
 * y `npm run db:migrate` lo ejecuta en la base de datos.
 *
 * El diseño completo, con el porqué de cada decisión, está en el documento
 * "Modelo de datos del dashboard de inversiones".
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
// Tipos enumerados
// PostgreSQL tiene enums de verdad: la base de datos rechaza cualquier valor
// que no esté en la lista, y Drizzle convierte la lista en un tipo de TypeScript.
// ---------------------------------------------------------------------------

export const brokerEnum = pgEnum('broker', ['myinvestor', 'revolut', 'other']);

export const memberRoleEnum = pgEnum('member_role', ['owner', 'viewer']);

/** Qué tipo de producto es (el "vehículo"). */
export const assetTypeEnum = pgEnum('asset_type', ['stock', 'etf', 'fund', 'crypto']);

/** Qué hay dentro del producto. El ETF de oro es type=etf pero asset_class=gold. */
export const assetClassEnum = pgEnum('asset_class', ['equity', 'bond', 'gold', 'silver', 'crypto', 'cash']);

export const transactionTypeEnum = pgEnum('transaction_type', [
  'opening', // posición inicial (por ejemplo, cargada desde una captura)
  'buy',
  'sell',
  'dividend',
  'interest',
]);

/** De dónde vino cada operación. */
export const transactionSourceEnum = pgEnum('transaction_source', [
  'screenshot',
  'myinvestor_pdf',
  'revolut_csv',
  'manual',
  'estimated', // dividendo calculado por la app; se sustituye cuando llega el real
]);

// ---------------------------------------------------------------------------
// Precisión de los números de dinero
// NUMERIC guarda decimales exactos (nada de 0.30000000000000004).
// 20 dígitos en total, 8 de ellos decimales: da para bitcoin (0,00012345)
// y para participaciones de fondos.
// Drizzle los devuelve como texto ("154.35") para no perder precisión en JavaScript.
// ---------------------------------------------------------------------------
const money = (name: string) => numeric(name, { precision: 20, scale: 8 });

// ---------------------------------------------------------------------------
// Usuarios y cuentas
// ---------------------------------------------------------------------------

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(), // nunca la contraseña en claro
  name: text('name').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const accounts = pgTable('accounts', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(), // "MyInvestor común"
  broker: brokerEnum('broker').notNull(), // decide qué importador usar
  baseCurrency: char('base_currency', { length: 3 }).notNull().default('EUR'),
  // Fecha de la posición inicial: el importador ignora movimientos anteriores
  // para no contar dos veces lo que ya incluye la captura.
  openingDate: date('opening_date'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Tabla intermedia "muchos a muchos": una cuenta puede tener varias personas
 * (la cuenta común) y una persona varias cuentas.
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
// Activos y operaciones
// ---------------------------------------------------------------------------

/** Catálogo compartido por todos los usuarios: Amazon existe una sola vez. */
export const assets = pgTable(
  'assets',
  {
    id: serial('id').primaryKey(),
    type: assetTypeEnum('type').notNull(),
    assetClass: assetClassEnum('asset_class').notNull(),
    name: text('name').notNull(),
    ticker: text('ticker'), // AMZN (acciones, ETFs, cripto)
    exchange: text('exchange'), // NDQ, NYS, LSE...
    isin: text('isin').unique(), // IE00BYX5P602 (fondos)
    currency: char('currency', { length: 3 }).notNull(), // moneda en la que cotiza
  },
  (t) => [unique('assets_ticker_exchange_unique').on(t.ticker, t.exchange)],
);

/** Cada movimiento. Una compra en tres tramos son tres filas. */
export const transactions = pgTable('transactions', {
  id: serial('id').primaryKey(),
  accountId: integer('account_id')
    .notNull()
    .references(() => accounts.id, { onDelete: 'cascade' }),
  // Vacío en movimientos que no son de un activo (intereses de la cuenta).
  assetId: integer('asset_id').references(() => assets.id),
  type: transactionTypeEnum('type').notNull(),
  date: date('date').notNull(),
  quantity: money('quantity'), // títulos o participaciones
  price: money('price'), // precio por título, en "currency"
  fees: money('fees').notNull().default('0'),
  amount: money('amount'), // importe total (dividendos, intereses, o el cargo de una compra)
  taxWithheld: money('tax_withheld'), // retención en origen
  currency: char('currency', { length: 3 }).notNull(),
  fxRate: money('fx_rate'), // tipo de cambio que aplicó el bróker, si lo indica
  source: transactionSourceEnum('source').notNull(),
  // Huella SHA-256 de los datos de la operación: impide importarla dos veces.
  fingerprint: text('fingerprint').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// Precios, tipos de cambio y dividendos publicados
// ---------------------------------------------------------------------------

/** Historial: un precio de cierre por activo y día. */
export const prices = pgTable(
  'prices',
  {
    assetId: integer('asset_id')
      .notNull()
      .references(() => assets.id, { onDelete: 'cascade' }),
    date: date('date').notNull(),
    close: money('close').notNull(),
    source: text('source').notNull(), // de qué API vino
  },
  (t) => [primaryKey({ columns: [t.assetId, t.date] })],
);

/** Precio "de ahora": una fila por activo que se sobrescribe (máx. cada 15 min). */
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

/** Dividendos que publica cada activo; sirven para estimar los cobrados. */
export const dividendEvents = pgTable(
  'dividend_events',
  {
    assetId: integer('asset_id')
      .notNull()
      .references(() => assets.id, { onDelete: 'cascade' }),
    exDate: date('ex_date').notNull(), // cobra quien tiene acciones el día anterior
    payDate: date('pay_date'),
    amountPerShare: money('amount_per_share').notNull(), // bruto
    currency: char('currency', { length: 3 }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.assetId, t.exDate] })],
);
