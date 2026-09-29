ALTER TABLE "common_administrative_area_level_1" ALTER COLUMN "latitude" SET DATA TYPE numeric(9,7) USING "latitude"::numeric(9,7);--> statement-breakpoint
ALTER TABLE "common_administrative_area_level_1" ALTER COLUMN "longitude" SET DATA TYPE numeric(10,7) USING "longitude"::numeric(10,7);--> statement-breakpoint
ALTER TABLE "common_administrative_area_level_2" ALTER COLUMN "latitude" SET DATA TYPE numeric(9,7) USING "latitude"::numeric(9,7);--> statement-breakpoint
ALTER TABLE "common_administrative_area_level_2" ALTER COLUMN "longitude" SET DATA TYPE numeric(10,7) USING "longitude"::numeric(10,7);--> statement-breakpoint
ALTER TABLE "common_administrative_area_level_3" ALTER COLUMN "latitude" SET DATA TYPE numeric(9,7) USING "latitude"::numeric(9,7);--> statement-breakpoint
ALTER TABLE "common_administrative_area_level_3" ALTER COLUMN "longitude" SET DATA TYPE numeric(10,7) USING "longitude"::numeric(10,7);--> statement-breakpoint
ALTER TABLE "common_country" ALTER COLUMN "latitude" SET DATA TYPE numeric(9,7) USING "latitude"::numeric(9,7);--> statement-breakpoint
ALTER TABLE "common_country" ALTER COLUMN "longitude" SET DATA TYPE numeric(10,7) USING "longitude"::numeric(10,7);