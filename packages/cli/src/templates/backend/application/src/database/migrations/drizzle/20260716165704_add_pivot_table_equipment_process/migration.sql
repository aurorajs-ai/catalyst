CREATE TABLE "production_planning_equipment_process" (
	"equipment_id" uuid,
	"process_id" uuid,
	CONSTRAINT "production_planning_equipment_process_pkey" PRIMARY KEY("equipment_id","process_id")
);
--> statement-breakpoint
DROP INDEX "production_planning_equipment_processes";--> statement-breakpoint
ALTER TABLE "production_planning_equipment" DROP COLUMN "processes";