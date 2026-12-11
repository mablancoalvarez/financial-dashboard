CREATE TYPE "public"."asset_class" AS ENUM('equity', 'bond', 'gold', 'silver', 'crypto', 'cash');--> statement-breakpoint
CREATE TYPE "public"."asset_type" AS ENUM('stock', 'etf', 'fund', 'crypto');--> statement-breakpoint
CREATE TYPE "public"."broker" AS ENUM('myinvestor', 'revolut', 'other');--> statement-breakpoint
CREATE TYPE "public"."member_role" AS ENUM('owner', 'viewer');--> statement-breakpoint
CREATE TYPE "public"."transaction_source" AS ENUM('screenshot', 'myinvestor_pdf', 'revolut_csv', 'manual', 'estimated');--> statement-breakpoint
CREATE TYPE "public"."transaction_type" AS ENUM('opening', 'buy', 'sell', 'dividend', 'interest');--> statement-breakpoint
CREATE TABLE "account_members" (
	"account_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"role" "member_role" DEFAULT 'owner' NOT NULL,
	"display_name" text,
	CONSTRAINT "account_members_account_id_user_id_pk" PRIMARY KEY("account_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "accounts" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"broker" "broker" NOT NULL,
	"base_currency" char(3) DEFAULT 'EUR' NOT NULL,
	"opening_date" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assets" (
	"id" serial PRIMARY KEY NOT NULL,
	"type" "asset_type" NOT NULL,
	"asset_class" "asset_class" NOT NULL,
	"name" text NOT NULL,
	"ticker" text,
	"exchange" text,
	"isin" text,
	"currency" char(3) NOT NULL,
	CONSTRAINT "assets_isin_unique" UNIQUE("isin"),
	CONSTRAINT "assets_ticker_exchange_unique" UNIQUE("ticker","exchange")
);
--> statement-breakpoint
CREATE TABLE "dividend_events" (
	"asset_id" integer NOT NULL,
	"ex_date" date NOT NULL,
	"pay_date" date,
	"amount_per_share" numeric(20, 8) NOT NULL,
	"currency" char(3) NOT NULL,
	CONSTRAINT "dividend_events_asset_id_ex_date_pk" PRIMARY KEY("asset_id","ex_date")
);
--> statement-breakpoint
CREATE TABLE "fx_rates" (
	"date" date NOT NULL,
	"from_currency" char(3) NOT NULL,
	"to_currency" char(3) NOT NULL,
	"rate" numeric(20, 8) NOT NULL,
	CONSTRAINT "fx_rates_date_from_currency_to_currency_pk" PRIMARY KEY("date","from_currency","to_currency")
);
--> statement-breakpoint
CREATE TABLE "latest_quotes" (
	"asset_id" integer PRIMARY KEY NOT NULL,
	"price" numeric(20, 8) NOT NULL,
	"fetched_at" timestamp with time zone NOT NULL,
	"source" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "prices" (
	"asset_id" integer NOT NULL,
	"date" date NOT NULL,
	"close" numeric(20, 8) NOT NULL,
	"source" text NOT NULL,
	CONSTRAINT "prices_asset_id_date_pk" PRIMARY KEY("asset_id","date")
);
--> statement-breakpoint
CREATE TABLE "transactions" (
	"id" serial PRIMARY KEY NOT NULL,
	"account_id" integer NOT NULL,
	"asset_id" integer,
	"type" "transaction_type" NOT NULL,
	"date" date NOT NULL,
	"quantity" numeric(20, 8),
	"price" numeric(20, 8),
	"fees" numeric(20, 8) DEFAULT '0' NOT NULL,
	"amount" numeric(20, 8),
	"tax_withheld" numeric(20, 8),
	"currency" char(3) NOT NULL,
	"fx_rate" numeric(20, 8),
	"source" "transaction_source" NOT NULL,
	"fingerprint" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "transactions_fingerprint_unique" UNIQUE("fingerprint")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "account_members" ADD CONSTRAINT "account_members_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account_members" ADD CONSTRAINT "account_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dividend_events" ADD CONSTRAINT "dividend_events_asset_id_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."assets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "latest_quotes" ADD CONSTRAINT "latest_quotes_asset_id_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."assets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prices" ADD CONSTRAINT "prices_asset_id_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."assets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_asset_id_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."assets"("id") ON DELETE no action ON UPDATE no action;