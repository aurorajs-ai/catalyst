ALTER TABLE "iam_account" ADD COLUMN "managed_by" varchar(64);--> statement-breakpoint
ALTER TABLE "iam_tenant" ADD COLUMN "managed_by" varchar(64);