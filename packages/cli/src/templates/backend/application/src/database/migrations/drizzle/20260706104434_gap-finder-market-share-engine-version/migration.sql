DROP INDEX "gf_market_share_company_hash_year";--> statement-breakpoint
ALTER TABLE "gap_finder_market_share" ADD COLUMN "engine_version" varchar(16) DEFAULT '1.0.0' NOT NULL;--> statement-breakpoint
ALTER TABLE "gap_finder_market_share" ALTER COLUMN "engine_version" DROP DEFAULT;--> statement-breakpoint
CREATE UNIQUE INDEX "gf_mkt_share_co_hash_year_ver" ON "gap_finder_market_share" ("company_id","peer_group_hash","fiscal_year","engine_version");