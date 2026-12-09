ALTER TABLE "tools_assistant_conversation" ADD COLUMN "account_username" varchar(128);--> statement-breakpoint
ALTER TABLE "tools_assistant_usage" ADD COLUMN "account_username" varchar(128);