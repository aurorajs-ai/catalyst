ALTER TABLE "o_auth_access_token" ALTER COLUMN "token" SET DATA TYPE varchar(2048);--> statement-breakpoint
ALTER TABLE "o_auth_refresh_token" ALTER COLUMN "token" SET DATA TYPE varchar(2048);