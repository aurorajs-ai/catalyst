CREATE TABLE "gap_finder_ai_price" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"provider" varchar(64) NOT NULL,
	"model" varchar(128) NOT NULL,
	"input_per_mtok" numeric(12,4),
	"output_per_mtok" numeric(12,4),
	"cached_per_mtok" numeric(12,4),
	"valid_from" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "gap_finder_ai_task_config" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"task" varchar(64) NOT NULL,
	"provider" varchar(64) NOT NULL,
	"model" varchar(128) NOT NULL,
	"params" json,
	"fallback" json,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "gap_finder_ai_usage" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"called_at" timestamp with time zone NOT NULL,
	"provider" varchar(64) NOT NULL,
	"model" varchar(128) NOT NULL,
	"task" varchar(64) NOT NULL,
	"input_tokens" integer,
	"output_tokens" integer,
	"cached_tokens" integer,
	"cost_usd" numeric(12,6),
	"study_run_id" uuid,
	"prompt_version" varchar(64),
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "gap_finder_analyst_estimate" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"company_id" uuid NOT NULL,
	"target_fiscal_year" integer NOT NULL,
	"estimate_date" timestamp with time zone NOT NULL,
	"revenue_estimate" numeric(18,2),
	"eps_estimate" numeric(12,4),
	"revenue_estimate_high" numeric(18,2),
	"revenue_estimate_low" numeric(18,2),
	"analyst_count" integer,
	"source" varchar(64),
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "gap_finder_annual_financial" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"company_id" uuid NOT NULL,
	"fiscal_year" integer NOT NULL,
	"revenue" numeric(18,2),
	"ebitda" numeric(18,2),
	"ebit" numeric(18,2),
	"net_income" numeric(18,2),
	"fcf" numeric(18,2),
	"total_debt" numeric(18,2),
	"net_debt" numeric(18,2),
	"cash" numeric(18,2),
	"equity" numeric(18,2),
	"shares_outstanding" numeric(18,2),
	"gross_margin" numeric(10,4),
	"ebitda_margin" numeric(10,4),
	"net_margin" numeric(10,4),
	"roic" numeric(10,4),
	"roe" numeric(10,4),
	"filing_date" timestamp with time zone,
	"source" varchar(64),
	"ingested_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "gap_finder_backtest_result" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"backtest_run_id" uuid NOT NULL,
	"as_of" timestamp with time zone NOT NULL,
	"company_id" uuid NOT NULL,
	"verdict" varchar NOT NULL,
	"composite_score" numeric(10,4) NOT NULL,
	"fwd_return_6_m" numeric(8,4),
	"fwd_return_12_m" numeric(8,4),
	"fwd_return_24_m" numeric(8,4),
	"sector_return_12_m" numeric(8,4),
	"market_return_12_m" numeric(8,4),
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "gap_finder_backtest_run" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"engine_version" varchar(16) NOT NULL,
	"universe" varchar(255) NOT NULL,
	"period_start" timestamp with time zone NOT NULL,
	"period_end" timestamp with time zone NOT NULL,
	"rebalance" varchar(16) DEFAULT 'QUARTERLY' NOT NULL,
	"params" json,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "gap_finder_company" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"ticker" varchar(16) NOT NULL,
	"name" varchar(255),
	"sector" varchar(128),
	"industry" varchar(128),
	"country" varchar(64),
	"cik" varchar(16),
	"isin" varchar(16),
	"fiscal_year_end" varchar(8),
	"reporting_currency" varchar(8),
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "gap_finder_decision_review" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"decision_id" uuid NOT NULL,
	"horizon_months" integer NOT NULL,
	"asset_return_pct" numeric(8,4),
	"sector_return_pct" numeric(8,4),
	"market_return_pct" numeric(8,4),
	"alpha_vs_sector_pct" numeric(8,4),
	"alpha_vs_market_pct" numeric(8,4),
	"range_reached" boolean,
	"computed_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "gap_finder_decision" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"study_id" uuid NOT NULL,
	"company_id" uuid NOT NULL,
	"outcome" varchar NOT NULL,
	"comment" text NOT NULL,
	"discard_category" varchar,
	"wait_kind" varchar,
	"interest_price_low" numeric(12,4),
	"interest_price_high" numeric(12,4),
	"own_thesis" text,
	"kill_criteria" json,
	"price_at_decision" numeric(12,4) NOT NULL,
	"benchmark_sector" varchar(16),
	"benchmark_market" varchar(16),
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "gap_finder_ingestion_quarantine" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"source" varchar(64) NOT NULL,
	"payload" json NOT NULL,
	"rule_violated" varchar(255) NOT NULL,
	"is_resolved" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "gap_finder_investment_idea" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"ticker" varchar(16) NOT NULL,
	"source" varchar(64) NOT NULL,
	"investor" varchar(128),
	"action" varchar NOT NULL,
	"captured_at" timestamp with time zone NOT NULL,
	"raw" json,
	"is_studied" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "gap_finder_market_share" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"company_id" uuid NOT NULL,
	"peer_group_hash" varchar(64) NOT NULL,
	"fiscal_year" integer NOT NULL,
	"revenue_share_pct" numeric(8,4),
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "gap_finder_peer_group" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"company_id" uuid NOT NULL,
	"peer_company_id" uuid NOT NULL,
	"source" varchar DEFAULT 'MANUAL' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "gap_finder_position_event" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"position_id" uuid NOT NULL,
	"kind" varchar NOT NULL,
	"event_date" timestamp with time zone NOT NULL,
	"price" numeric(12,4) NOT NULL,
	"quantity" numeric(18,4) NOT NULL,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "gap_finder_position" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"company_id" uuid NOT NULL,
	"decision_id" uuid NOT NULL,
	"status" varchar DEFAULT 'OPEN' NOT NULL,
	"opened_at" timestamp with time zone,
	"closed_at" timestamp with time zone,
	"exit_reason" varchar,
	"exit_kill_criterion" text,
	"realized_pnl" numeric(18,2),
	"realized_pnl_pct" numeric(8,4),
	"benchmark_sector_return_pct" numeric(8,4),
	"benchmark_market_return_pct" numeric(8,4),
	"alpha_vs_sector_pct" numeric(8,4),
	"alpha_vs_market_pct" numeric(8,4),
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "gap_finder_sentiment_snapshot" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"scope" varchar NOT NULL,
	"scope_key" varchar(36) NOT NULL,
	"snapshot_date" timestamp with time zone NOT NULL,
	"vix" numeric(10,4),
	"vix_term_ratio" numeric(10,4),
	"put_call" numeric(10,4),
	"aaii_spread" numeric(10,4),
	"hy_spread" numeric(10,4),
	"breadth_pct_above_200_ma" numeric(10,4),
	"rel_strength_3_m" numeric(10,4),
	"etf_flows_1_m" numeric(10,4),
	"news_sentiment" numeric(10,4),
	"social_bull_ratio" numeric(10,4),
	"mention_volume" integer,
	"short_interest_pct" numeric(10,4),
	"days_to_cover" numeric(10,4),
	"iv_rank" numeric(10,4),
	"revision_ratio" numeric(10,4),
	"insider_net_buys" integer,
	"composite_score" numeric(10,4),
	"percentile_1_y" numeric(10,4),
	"raw" json,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "gap_finder_source_registry" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"code" varchar(64) NOT NULL,
	"capabilities" json NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"last_healthcheck" timestamp with time zone,
	"health" varchar DEFAULT 'UNKNOWN' NOT NULL,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "gap_finder_special_situation" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"company_id" uuid NOT NULL,
	"type" varchar NOT NULL,
	"detected_date" timestamp with time zone NOT NULL,
	"event_date" timestamp with time zone,
	"source_url" varchar(2046),
	"summary" text,
	"status" varchar(64),
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "gap_finder_study_run" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"ticker" varchar(16) NOT NULL,
	"origin" varchar NOT NULL,
	"note" text,
	"status" varchar DEFAULT 'QUEUED' NOT NULL,
	"current_step" varchar,
	"study_id" uuid,
	"error" text,
	"started_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "gap_finder_study" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"company_id" uuid NOT NULL,
	"study_date" timestamp with time zone NOT NULL,
	"price" numeric(12,4) NOT NULL,
	"market_cap" numeric(18,2) NOT NULL,
	"enterprise_value" numeric(18,2) NOT NULL,
	"pe_ttm" numeric(10,4),
	"pe_fwd" numeric(10,4),
	"ev_ebitda" numeric(10,4),
	"ev_sales" numeric(10,4),
	"p_fcf" numeric(10,4),
	"peg" numeric(10,4),
	"fcf_yield" numeric(10,4),
	"net_debt_ebitda" numeric(10,4),
	"debt_equity" numeric(10,4),
	"interest_coverage" numeric(10,4),
	"peer_median_pe_fwd" numeric(10,4),
	"peer_median_ev_ebitda" numeric(10,4),
	"peer_median_net_debt_ebitda" numeric(10,4),
	"sector_avg_pe" numeric(10,4),
	"market_avg_pe" numeric(10,4),
	"market_sentiment_pct" numeric(10,4),
	"sector_sentiment_pct" numeric(10,4),
	"asset_sentiment_pct" numeric(10,4),
	"sentiment_context" text,
	"composite_score" numeric(10,4) NOT NULL,
	"verdict" varchar NOT NULL,
	"fair_value_low" numeric(12,4) NOT NULL,
	"fair_value_base" numeric(12,4) NOT NULL,
	"fair_value_high" numeric(12,4) NOT NULL,
	"upside_base_pct" numeric(8,4) NOT NULL,
	"thesis_summary" text,
	"sector_outlook" text,
	"full_report" json,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "gap_finder_ticker_history" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"company_id" uuid NOT NULL,
	"ticker" varchar(16) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "gap_finder_watchlist_item" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"company_id" uuid NOT NULL,
	"decision_id" uuid NOT NULL,
	"status" varchar DEFAULT 'WAITING' NOT NULL,
	"next_earnings" timestamp with time zone,
	"notes" text,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_ai_price_row_id" ON "gap_finder_ai_price" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gf_ai_price_provider_model_valid_from" ON "gap_finder_ai_price" ("provider","model","valid_from");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_ai_task_config_row_id" ON "gap_finder_ai_task_config" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_ai_task_config_task" ON "gap_finder_ai_task_config" ("task");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_ai_usage_row_id" ON "gap_finder_ai_usage" ("row_id");--> statement-breakpoint
CREATE INDEX "gap_finder_ai_usage_task" ON "gap_finder_ai_usage" ("task");--> statement-breakpoint
CREATE INDEX "gap_finder_ai_usage_study_run_id" ON "gap_finder_ai_usage" ("study_run_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_analyst_estimate_row_id" ON "gap_finder_analyst_estimate" ("row_id");--> statement-breakpoint
CREATE INDEX "gap_finder_analyst_estimate_company_id" ON "gap_finder_analyst_estimate" ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_annual_financial_row_id" ON "gap_finder_annual_financial" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gf_annual_financial_company_year" ON "gap_finder_annual_financial" ("company_id","fiscal_year");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_backtest_result_row_id" ON "gap_finder_backtest_result" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gf_backtest_result_run_asof_company" ON "gap_finder_backtest_result" ("backtest_run_id","as_of","company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_backtest_run_row_id" ON "gap_finder_backtest_run" ("row_id");--> statement-breakpoint
CREATE INDEX "gap_finder_backtest_run_engine_version" ON "gap_finder_backtest_run" ("engine_version");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_company_row_id" ON "gap_finder_company" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_company_ticker" ON "gap_finder_company" ("ticker");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_decision_review_row_id" ON "gap_finder_decision_review" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gf_decision_review_decision_horizon" ON "gap_finder_decision_review" ("decision_id","horizon_months");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_decision_row_id" ON "gap_finder_decision" ("row_id");--> statement-breakpoint
CREATE INDEX "gap_finder_decision_study_id" ON "gap_finder_decision" ("study_id");--> statement-breakpoint
CREATE INDEX "gap_finder_decision_company_id" ON "gap_finder_decision" ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_ingestion_quarantine_row_id" ON "gap_finder_ingestion_quarantine" ("row_id");--> statement-breakpoint
CREATE INDEX "gap_finder_ingestion_quarantine_source" ON "gap_finder_ingestion_quarantine" ("source");--> statement-breakpoint
CREATE INDEX "gap_finder_ingestion_quarantine_is_resolved" ON "gap_finder_ingestion_quarantine" ("is_resolved");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_investment_idea_row_id" ON "gap_finder_investment_idea" ("row_id");--> statement-breakpoint
CREATE INDEX "gap_finder_investment_idea_ticker" ON "gap_finder_investment_idea" ("ticker");--> statement-breakpoint
CREATE INDEX "gap_finder_investment_idea_source" ON "gap_finder_investment_idea" ("source");--> statement-breakpoint
CREATE INDEX "gap_finder_investment_idea_is_studied" ON "gap_finder_investment_idea" ("is_studied");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_market_share_row_id" ON "gap_finder_market_share" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gf_market_share_company_hash_year" ON "gap_finder_market_share" ("company_id","peer_group_hash","fiscal_year");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_peer_group_row_id" ON "gap_finder_peer_group" ("row_id");--> statement-breakpoint
CREATE INDEX "gap_finder_peer_group_company_id" ON "gap_finder_peer_group" ("company_id");--> statement-breakpoint
CREATE INDEX "gap_finder_peer_group_peer_company_id" ON "gap_finder_peer_group" ("peer_company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_position_event_row_id" ON "gap_finder_position_event" ("row_id");--> statement-breakpoint
CREATE INDEX "gap_finder_position_event_position_id" ON "gap_finder_position_event" ("position_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_position_row_id" ON "gap_finder_position" ("row_id");--> statement-breakpoint
CREATE INDEX "gap_finder_position_company_id" ON "gap_finder_position" ("company_id");--> statement-breakpoint
CREATE INDEX "gap_finder_position_decision_id" ON "gap_finder_position" ("decision_id");--> statement-breakpoint
CREATE INDEX "gap_finder_position_status" ON "gap_finder_position" ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_sentiment_snapshot_row_id" ON "gap_finder_sentiment_snapshot" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gf_sentiment_snapshot_scope_key_date" ON "gap_finder_sentiment_snapshot" ("scope","scope_key","snapshot_date");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_source_registry_row_id" ON "gap_finder_source_registry" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_source_registry_code" ON "gap_finder_source_registry" ("code");--> statement-breakpoint
CREATE INDEX "gap_finder_source_registry_health" ON "gap_finder_source_registry" ("health");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_special_situation_row_id" ON "gap_finder_special_situation" ("row_id");--> statement-breakpoint
CREATE INDEX "gap_finder_special_situation_company_id" ON "gap_finder_special_situation" ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_study_run_row_id" ON "gap_finder_study_run" ("row_id");--> statement-breakpoint
CREATE INDEX "gap_finder_study_run_ticker" ON "gap_finder_study_run" ("ticker");--> statement-breakpoint
CREATE INDEX "gap_finder_study_run_status" ON "gap_finder_study_run" ("status");--> statement-breakpoint
CREATE INDEX "gap_finder_study_run_study_id" ON "gap_finder_study_run" ("study_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_study_row_id" ON "gap_finder_study" ("row_id");--> statement-breakpoint
CREATE INDEX "gap_finder_study_company_id" ON "gap_finder_study" ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_ticker_history_row_id" ON "gap_finder_ticker_history" ("row_id");--> statement-breakpoint
CREATE INDEX "gap_finder_ticker_history_company_id" ON "gap_finder_ticker_history" ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gap_finder_watchlist_item_row_id" ON "gap_finder_watchlist_item" ("row_id");--> statement-breakpoint
CREATE INDEX "gap_finder_watchlist_item_company_id" ON "gap_finder_watchlist_item" ("company_id");--> statement-breakpoint
CREATE INDEX "gap_finder_watchlist_item_decision_id" ON "gap_finder_watchlist_item" ("decision_id");--> statement-breakpoint
CREATE INDEX "gap_finder_watchlist_item_status" ON "gap_finder_watchlist_item" ("status");--> statement-breakpoint
ALTER TABLE "gap_finder_ai_usage" ADD CONSTRAINT "gap_finder_ai_usage_study_run_id_gap_finder_study_run_id_fkey" FOREIGN KEY ("study_run_id") REFERENCES "gap_finder_study_run"("id");--> statement-breakpoint
ALTER TABLE "gap_finder_analyst_estimate" ADD CONSTRAINT "gap_finder_analyst_estimate_LQrSTWnMsZah_fkey" FOREIGN KEY ("company_id") REFERENCES "gap_finder_company"("id");--> statement-breakpoint
ALTER TABLE "gap_finder_annual_financial" ADD CONSTRAINT "gap_finder_annual_financial_Q3zuBZOj6QoJ_fkey" FOREIGN KEY ("company_id") REFERENCES "gap_finder_company"("id");--> statement-breakpoint
ALTER TABLE "gap_finder_backtest_result" ADD CONSTRAINT "gap_finder_backtest_result_Bcjl0ovUlaBf_fkey" FOREIGN KEY ("backtest_run_id") REFERENCES "gap_finder_backtest_run"("id");--> statement-breakpoint
ALTER TABLE "gap_finder_backtest_result" ADD CONSTRAINT "gap_finder_backtest_result_KEbQXw1J1kMp_fkey" FOREIGN KEY ("company_id") REFERENCES "gap_finder_company"("id");--> statement-breakpoint
ALTER TABLE "gap_finder_decision_review" ADD CONSTRAINT "gap_finder_decision_review_gSM5O2hG4WSL_fkey" FOREIGN KEY ("decision_id") REFERENCES "gap_finder_decision"("id");--> statement-breakpoint
ALTER TABLE "gap_finder_decision" ADD CONSTRAINT "gap_finder_decision_study_id_gap_finder_study_id_fkey" FOREIGN KEY ("study_id") REFERENCES "gap_finder_study"("id");--> statement-breakpoint
ALTER TABLE "gap_finder_decision" ADD CONSTRAINT "gap_finder_decision_company_id_gap_finder_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "gap_finder_company"("id");--> statement-breakpoint
ALTER TABLE "gap_finder_market_share" ADD CONSTRAINT "gap_finder_market_share_company_id_gap_finder_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "gap_finder_company"("id");--> statement-breakpoint
ALTER TABLE "gap_finder_peer_group" ADD CONSTRAINT "gap_finder_peer_group_company_id_gap_finder_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "gap_finder_company"("id");--> statement-breakpoint
ALTER TABLE "gap_finder_peer_group" ADD CONSTRAINT "gap_finder_peer_group_cV5I1eR29fV3_fkey" FOREIGN KEY ("peer_company_id") REFERENCES "gap_finder_company"("id");--> statement-breakpoint
ALTER TABLE "gap_finder_position_event" ADD CONSTRAINT "gap_finder_position_event_tpp7bqGtgCTq_fkey" FOREIGN KEY ("position_id") REFERENCES "gap_finder_position"("id");--> statement-breakpoint
ALTER TABLE "gap_finder_position" ADD CONSTRAINT "gap_finder_position_company_id_gap_finder_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "gap_finder_company"("id");--> statement-breakpoint
ALTER TABLE "gap_finder_position" ADD CONSTRAINT "gap_finder_position_decision_id_gap_finder_decision_id_fkey" FOREIGN KEY ("decision_id") REFERENCES "gap_finder_decision"("id");--> statement-breakpoint
ALTER TABLE "gap_finder_special_situation" ADD CONSTRAINT "gap_finder_special_situation_1KmEmeF5sEwe_fkey" FOREIGN KEY ("company_id") REFERENCES "gap_finder_company"("id");--> statement-breakpoint
ALTER TABLE "gap_finder_study_run" ADD CONSTRAINT "gap_finder_study_run_study_id_gap_finder_study_id_fkey" FOREIGN KEY ("study_id") REFERENCES "gap_finder_study"("id");--> statement-breakpoint
ALTER TABLE "gap_finder_study" ADD CONSTRAINT "gap_finder_study_company_id_gap_finder_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "gap_finder_company"("id");--> statement-breakpoint
ALTER TABLE "gap_finder_ticker_history" ADD CONSTRAINT "gap_finder_ticker_history_company_id_gap_finder_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "gap_finder_company"("id");--> statement-breakpoint
ALTER TABLE "gap_finder_watchlist_item" ADD CONSTRAINT "gap_finder_watchlist_item_company_id_gap_finder_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "gap_finder_company"("id");--> statement-breakpoint
ALTER TABLE "gap_finder_watchlist_item" ADD CONSTRAINT "gap_finder_watchlist_item_re9LtPpmvZpv_fkey" FOREIGN KEY ("decision_id") REFERENCES "gap_finder_decision"("id");