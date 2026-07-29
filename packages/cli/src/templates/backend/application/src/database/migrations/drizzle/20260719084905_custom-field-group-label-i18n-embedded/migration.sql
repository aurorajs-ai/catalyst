ALTER TABLE "tools_custom_field_group" ADD COLUMN "label_i18n" jsonb;--> statement-breakpoint
ALTER TABLE "tools_custom_field_group" ADD COLUMN "label_i18n_search_text" text;--> statement-breakpoint
ALTER TABLE "tools_custom_field_group" DROP COLUMN "label_i_18_n";--> statement-breakpoint
ALTER TABLE "tools_custom_field_group" DROP COLUMN "search_text";--> statement-breakpoint
ALTER TABLE "tools_custom_field_group" ALTER COLUMN "translated_locales" SET DATA TYPE varchar(10)[] USING "translated_locales"::varchar(10)[];