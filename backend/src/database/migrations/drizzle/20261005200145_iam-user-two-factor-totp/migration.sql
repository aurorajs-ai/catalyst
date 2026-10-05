ALTER TABLE "iam_user" ADD COLUMN "two_factor_authentication_last_used_step" bigint;--> statement-breakpoint
ALTER TABLE "iam_user" ADD COLUMN "two_factor_authentication_failed_attempts" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "iam_user" ADD COLUMN "two_factor_authentication_locked_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "iam_user" ADD COLUMN "two_factor_authentication_recovery_codes" varchar(1022);--> statement-breakpoint
ALTER TABLE "iam_user" ADD COLUMN "two_factor_authentication_challenge_hash" varchar(64);--> statement-breakpoint
ALTER TABLE "iam_user" ADD COLUMN "two_factor_authentication_challenge_expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "iam_user" ALTER COLUMN "two_factor_authentication_secret" SET DATA TYPE text USING "two_factor_authentication_secret"::text;