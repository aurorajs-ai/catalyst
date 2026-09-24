ALTER TABLE "common_administrative_area_level_1" RENAME COLUMN "custom_code" TO "external_id";--> statement-breakpoint
ALTER TABLE "common_administrative_area_level_2" RENAME COLUMN "custom_code" TO "external_id";--> statement-breakpoint
ALTER TABLE "common_administrative_area_level_3" RENAME COLUMN "custom_code" TO "external_id";--> statement-breakpoint
ALTER TABLE "common_country" RENAME COLUMN "custom_code" TO "external_id";--> statement-breakpoint
ALTER TABLE "common_lang" RENAME COLUMN "custom_code" TO "external_id";--> statement-breakpoint
ALTER INDEX "common_administrative_area_level_1_custom_code" RENAME TO "common_administrative_area_level_1_external_id";--> statement-breakpoint
ALTER INDEX "common_administrative_area_level_2_custom_code" RENAME TO "common_administrative_area_level_2_external_id";--> statement-breakpoint
ALTER INDEX "common_administrative_area_level_3_custom_code" RENAME TO "common_administrative_area_level_3_external_id";--> statement-breakpoint
ALTER INDEX "common_country_custom_code" RENAME TO "common_country_external_id";--> statement-breakpoint
ALTER INDEX "common_lang_custom_code" RENAME TO "common_lang_external_id";