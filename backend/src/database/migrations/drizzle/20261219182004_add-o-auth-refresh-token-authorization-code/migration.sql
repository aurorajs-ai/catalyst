DROP INDEX "o_auth_refresh_token_family_id";--> statement-breakpoint
ALTER TABLE "o_auth_refresh_token" ADD COLUMN "authorization_code_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "o_auth_refresh_token" DROP COLUMN "family_id";--> statement-breakpoint
CREATE INDEX "o_auth_refresh_token_authorization_code_id" ON "o_auth_refresh_token" ("authorization_code_id");--> statement-breakpoint
ALTER TABLE "o_auth_refresh_token" ADD CONSTRAINT "o_auth_refresh_token_N07VXM0snKvF_fkey" FOREIGN KEY ("authorization_code_id") REFERENCES "o_auth_authorization_code"("id");