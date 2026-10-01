CREATE TABLE "o_auth_session" (
	"id" uuid PRIMARY KEY,
	"account_id" uuid NOT NULL,
	"is_revoked" boolean DEFAULT false NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "iam_user" ADD COLUMN "failed_login_attempts" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "iam_user" ADD COLUMN "locked_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "o_auth_refresh_token" ADD COLUMN "token_hash" char(64) NOT NULL;--> statement-breakpoint
ALTER TABLE "o_auth_refresh_token" ADD COLUMN "family_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "o_auth_refresh_token" DROP COLUMN "token";--> statement-breakpoint
ALTER TABLE "o_auth_refresh_token" DROP COLUMN "deleted_at";--> statement-breakpoint
ALTER TABLE "o_auth_access_token" DROP COLUMN "token";--> statement-breakpoint
ALTER TABLE "o_auth_access_token" DROP COLUMN "name";--> statement-breakpoint
ALTER TABLE "o_auth_access_token" DROP COLUMN "deleted_at";--> statement-breakpoint
ALTER TABLE "o_auth_credential" DROP COLUMN "deleted_at";--> statement-breakpoint
CREATE UNIQUE INDEX "o_auth_refresh_token_token_hash" ON "o_auth_refresh_token" ("token_hash");--> statement-breakpoint
CREATE INDEX "o_auth_refresh_token_family_id" ON "o_auth_refresh_token" ("family_id");--> statement-breakpoint
CREATE INDEX "o_auth_session_account_id" ON "o_auth_session" ("account_id");