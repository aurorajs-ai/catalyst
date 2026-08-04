ALTER TABLE "tools_custom_field_option" RENAME COLUMN "label_i_18_n" TO "label_i18n";--> statement-breakpoint
ALTER TABLE "tools_custom_field_option" RENAME COLUMN "search_text" TO "label_i18n_search_text";--> statement-breakpoint
ALTER TABLE "tools_custom_field_option" ALTER COLUMN "translated_locales" SET DATA TYPE varchar(10)[] USING "translated_locales"::varchar(10)[];