-- Custom SQL migration file, put your code below! --

-- Rules written one by one, before decision tables existed. From now on a rule exists only as the
-- projection of a definition row, and `definition_id` / `definition_row_id` become NOT NULL in the
-- next migration (`add-rules-engine-decision-tables`), so every rule without a definition has to go
-- first. Counts measured on the development database at authoring time (2026-10-07):
-- 0 rules, 0 conditions, 0 actions.

-- Children first: conditions and actions reference the rules the last statement deletes.
DELETE FROM "automation_rules_engine_action";
--> statement-breakpoint

DELETE FROM "automation_rules_engine_condition";
--> statement-breakpoint

DELETE FROM "automation_rules_engine_rule";
