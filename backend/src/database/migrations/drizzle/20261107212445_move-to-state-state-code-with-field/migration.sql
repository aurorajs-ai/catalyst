-- MOVE_TO_STATE now stores `stateCode` as `<field>:<code>`. Every machine so far lives on `stateId`
-- (the previous migration backfilled `field = 'stateId'`), so a saved bare code becomes `stateId:<code>`.
-- Idempotent: a value that already holds ':' is skipped.
UPDATE "automation_rules_engine_action" AS "action"
SET "parameters" = jsonb_set("action"."parameters", '{stateCode}', to_jsonb('stateId:' || ("action"."parameters"->>'stateCode')))
FROM "automation_rules_engine_action_type" AS "action_type"
WHERE "action"."action_type_id" = "action_type"."id"
  AND "action_type"."code" = 'MOVE_TO_STATE'
  AND "action"."parameters"->'stateCode' IS NOT NULL
  AND jsonb_typeof("action"."parameters"->'stateCode') = 'string'
  AND position(':' IN ("action"."parameters"->>'stateCode')) = 0;--> statement-breakpoint
UPDATE "automation_rules_engine_definition_cell" AS "cell"
SET "parameters" = jsonb_set("cell"."parameters", '{stateCode}', to_jsonb('stateId:' || ("cell"."parameters"->>'stateCode')))
FROM "automation_rules_engine_definition_column" AS "col"
JOIN "automation_rules_engine_action_type" AS "action_type" ON "col"."action_type_id" = "action_type"."id"
WHERE "cell"."column_id" = "col"."id"
  AND "action_type"."code" = 'MOVE_TO_STATE'
  AND "cell"."parameters"->'stateCode' IS NOT NULL
  AND jsonb_typeof("cell"."parameters"->'stateCode') = 'string'
  AND position(':' IN ("cell"."parameters"->>'stateCode')) = 0;
