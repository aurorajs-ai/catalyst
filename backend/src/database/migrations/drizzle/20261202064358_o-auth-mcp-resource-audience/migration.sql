ALTER TABLE "o_auth_access_token" ADD COLUMN "audience" varchar(2046);--> statement-breakpoint
ALTER TABLE "o_auth_authorization_code" ADD COLUMN "resource" varchar(2046);--> statement-breakpoint
ALTER TABLE "o_auth_application" ALTER COLUMN "code" SET DATA TYPE varchar(255) USING "code"::varchar(255);