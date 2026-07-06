ALTER TABLE "gap_finder_backtest_run" ADD COLUMN "status" varchar DEFAULT 'QUEUED' NOT NULL;--> statement-breakpoint
ALTER TABLE "gap_finder_backtest_run" ADD COLUMN "current_step" varchar(64);--> statement-breakpoint
ALTER TABLE "gap_finder_backtest_run" ADD COLUMN "error" text;--> statement-breakpoint
ALTER TABLE "gap_finder_backtest_run" ADD COLUMN "started_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "gap_finder_backtest_run" ALTER COLUMN "started_at" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "gap_finder_backtest_run" ADD COLUMN "finished_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "gap_finder_backtest_run_status" ON "gap_finder_backtest_run" ("status");