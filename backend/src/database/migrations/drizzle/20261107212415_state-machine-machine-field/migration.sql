ALTER TABLE "automation_state_machine_machine" ADD COLUMN "field" varchar(128) DEFAULT 'stateId' NOT NULL;--> statement-breakpoint
ALTER TABLE "automation_state_machine_machine" ALTER COLUMN "field" DROP DEFAULT;--> statement-breakpoint
DROP INDEX "automation_state_machine_machine_entity_type";--> statement-breakpoint
CREATE UNIQUE INDEX "automation_state_machine_machine_entity_type_field" ON "automation_state_machine_machine" ("entity_type","field");
