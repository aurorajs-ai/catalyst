ALTER TABLE "automation_rules_engine_condition" ADD COLUMN "values" varchar(255)[];--> statement-breakpoint
ALTER TABLE "automation_rules_engine_definition_cell" ADD COLUMN "values" varchar(255)[];--> statement-breakpoint
ALTER TABLE "automation_rules_engine_field" ADD COLUMN "is_line" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "automation_rules_engine_operator" ADD COLUMN "value_kind" varchar DEFAULT 'SINGLE' NOT NULL;