ALTER TABLE "tools_custom_field_definition" ADD COLUMN "sort" smallint;--> statement-breakpoint
ALTER TABLE "tools_custom_field_definition" ADD COLUMN "classes" varchar(510);--> statement-breakpoint
ALTER TABLE "tools_custom_field_group" ADD COLUMN "is_tab" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "tools_custom_field_group" ADD COLUMN "header_classes" varchar(510);--> statement-breakpoint
ALTER TABLE "tools_custom_field_group" ALTER COLUMN "icon" SET DATA TYPE varchar(2046) USING "icon"::varchar(2046);