CREATE TABLE "o_auth_browser_session" (
	"id" uuid PRIMARY KEY,
	"token_hash" char(64) NOT NULL,
	"account_id" uuid NOT NULL,
	"access_token" text NOT NULL,
	"refresh_token" text NOT NULL,
	"access_token_expires_at" timestamp with time zone NOT NULL,
	"impersonated_account_id" uuid,
	"impersonation_access_token" text,
	"impersonation_expires_at" timestamp with time zone,
	"identity_key" varchar(64) NOT NULL,
	"renewal_lease_expires_at" timestamp with time zone,
	"is_revoked" boolean DEFAULT false NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone
);
--> statement-breakpoint
CREATE UNIQUE INDEX "o_auth_browser_session_token_hash" ON "o_auth_browser_session" ("token_hash");--> statement-breakpoint
CREATE INDEX "o_auth_browser_session_account_id" ON "o_auth_browser_session" ("account_id");--> statement-breakpoint
CREATE INDEX "o_auth_browser_session_expires_at" ON "o_auth_browser_session" ("expires_at");