ALTER TABLE "tools_assistant_conversation" ADD COLUMN "model" varchar(255);--> statement-breakpoint
ALTER TABLE "tools_assistant_conversation" ADD COLUMN "model_hosting" varchar;--> statement-breakpoint
ALTER TABLE "tools_assistant_conversation" ADD COLUMN "estimated_cost" numeric(15,8);