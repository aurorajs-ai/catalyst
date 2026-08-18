ALTER TABLE "gap_finder_ai_usage" DROP CONSTRAINT "gap_finder_ai_usage_study_run_id_gap_finder_study_run_id_fkey";--> statement-breakpoint
ALTER TABLE "gap_finder_analyst_estimate" DROP CONSTRAINT "gap_finder_analyst_estimate_LQrSTWnMsZah_fkey";--> statement-breakpoint
ALTER TABLE "gap_finder_annual_financial" DROP CONSTRAINT "gap_finder_annual_financial_Q3zuBZOj6QoJ_fkey";--> statement-breakpoint
ALTER TABLE "gap_finder_backtest_result" DROP CONSTRAINT "gap_finder_backtest_result_Bcjl0ovUlaBf_fkey";--> statement-breakpoint
ALTER TABLE "gap_finder_backtest_result" DROP CONSTRAINT "gap_finder_backtest_result_KEbQXw1J1kMp_fkey";--> statement-breakpoint
ALTER TABLE "gap_finder_decision_review" DROP CONSTRAINT "gap_finder_decision_review_gSM5O2hG4WSL_fkey";--> statement-breakpoint
ALTER TABLE "gap_finder_decision" DROP CONSTRAINT "gap_finder_decision_study_id_gap_finder_study_id_fkey";--> statement-breakpoint
ALTER TABLE "gap_finder_decision" DROP CONSTRAINT "gap_finder_decision_company_id_gap_finder_company_id_fkey";--> statement-breakpoint
ALTER TABLE "gap_finder_historical_price" DROP CONSTRAINT "gap_finder_historical_price_8HkL14VGCg14_fkey";--> statement-breakpoint
ALTER TABLE "gap_finder_market_share" DROP CONSTRAINT "gap_finder_market_share_company_id_gap_finder_company_id_fkey";--> statement-breakpoint
ALTER TABLE "gap_finder_peer_group" DROP CONSTRAINT "gap_finder_peer_group_company_id_gap_finder_company_id_fkey";--> statement-breakpoint
ALTER TABLE "gap_finder_peer_group" DROP CONSTRAINT "gap_finder_peer_group_cV5I1eR29fV3_fkey";--> statement-breakpoint
ALTER TABLE "gap_finder_position_event" DROP CONSTRAINT "gap_finder_position_event_tpp7bqGtgCTq_fkey";--> statement-breakpoint
ALTER TABLE "gap_finder_position" DROP CONSTRAINT "gap_finder_position_company_id_gap_finder_company_id_fkey";--> statement-breakpoint
ALTER TABLE "gap_finder_position" DROP CONSTRAINT "gap_finder_position_decision_id_gap_finder_decision_id_fkey";--> statement-breakpoint
ALTER TABLE "gap_finder_special_situation" DROP CONSTRAINT "gap_finder_special_situation_1KmEmeF5sEwe_fkey";--> statement-breakpoint
ALTER TABLE "gap_finder_study_run" DROP CONSTRAINT "gap_finder_study_run_study_id_gap_finder_study_id_fkey";--> statement-breakpoint
ALTER TABLE "gap_finder_study" DROP CONSTRAINT "gap_finder_study_company_id_gap_finder_company_id_fkey";--> statement-breakpoint
ALTER TABLE "gap_finder_ticker_history" DROP CONSTRAINT "gap_finder_ticker_history_company_id_gap_finder_company_id_fkey";--> statement-breakpoint
ALTER TABLE "gap_finder_watchlist_item" DROP CONSTRAINT "gap_finder_watchlist_item_company_id_gap_finder_company_id_fkey";--> statement-breakpoint
ALTER TABLE "gap_finder_watchlist_item" DROP CONSTRAINT "gap_finder_watchlist_item_re9LtPpmvZpv_fkey";--> statement-breakpoint
DROP TABLE "gap_finder_ai_price";--> statement-breakpoint
DROP TABLE "gap_finder_ai_task_config";--> statement-breakpoint
DROP TABLE "gap_finder_ai_usage";--> statement-breakpoint
DROP TABLE "gap_finder_analyst_estimate";--> statement-breakpoint
DROP TABLE "gap_finder_annual_financial";--> statement-breakpoint
DROP TABLE "gap_finder_backtest_result";--> statement-breakpoint
DROP TABLE "gap_finder_backtest_run";--> statement-breakpoint
DROP TABLE "gap_finder_company";--> statement-breakpoint
DROP TABLE "gap_finder_decision_review";--> statement-breakpoint
DROP TABLE "gap_finder_decision";--> statement-breakpoint
DROP TABLE "gap_finder_fx_rate";--> statement-breakpoint
DROP TABLE "gap_finder_historical_price";--> statement-breakpoint
DROP TABLE "gap_finder_ingestion_quarantine";--> statement-breakpoint
DROP TABLE "gap_finder_investment_idea";--> statement-breakpoint
DROP TABLE "gap_finder_market_share";--> statement-breakpoint
DROP TABLE "gap_finder_peer_group";--> statement-breakpoint
DROP TABLE "gap_finder_position_event";--> statement-breakpoint
DROP TABLE "gap_finder_position";--> statement-breakpoint
DROP TABLE "gap_finder_sentiment_snapshot";--> statement-breakpoint
DROP TABLE "gap_finder_source_registry";--> statement-breakpoint
DROP TABLE "gap_finder_special_situation";--> statement-breakpoint
DROP TABLE "gap_finder_study_run";--> statement-breakpoint
DROP TABLE "gap_finder_study";--> statement-breakpoint
DROP TABLE "gap_finder_ticker_history";--> statement-breakpoint
DROP TABLE "gap_finder_watchlist_item";