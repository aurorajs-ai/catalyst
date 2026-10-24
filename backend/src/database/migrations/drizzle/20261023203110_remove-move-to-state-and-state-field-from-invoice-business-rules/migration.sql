-- Custom SQL migration file, put your code below! --

-- The invoice business table runs only in `PROCESSING` and the portal no longer opts in to the
-- built-in state machine binding, so the action type `MOVE_TO_STATE` and the field `STATE` leave the
-- business entity (`BusinessPartnerPortalPurchaseInvoiceHeader`). The registrar never deletes
-- catalog rows, so without this purge both would stay selectable, and any stored rule using them
-- would fail every evaluation with `ACTION_TYPE_NOT_REGISTERED` / an unknown field. The
-- `DISCREPANCY_*` fields stay. Everything below is scoped to those two rows of that one entity: the
-- identification entity (a different entity) is never matched, and on a database without the rows
-- every statement deletes nothing.

-- Action type `MOVE_TO_STATE`, children first. The decision-table columns of the action type hold
-- cells (`column_id`), and both the columns and the generated rule actions reference the action type
-- with no ON DELETE.
DELETE FROM "automation_rules_engine_definition_cell"
WHERE "column_id" IN (
  SELECT "col"."id"
  FROM "automation_rules_engine_definition_column" AS "col"
  WHERE "col"."action_type_id" IN (
    SELECT "t"."id"
    FROM "automation_rules_engine_action_type" AS "t"
    INNER JOIN "automation_rules_engine_entity" AS "e" ON "e"."id" = "t"."entity_id"
    WHERE "t"."code" = 'MOVE_TO_STATE'
      AND "e"."entity_type" = 'BusinessPartnerPortalPurchaseInvoiceHeader'
  )
);
--> statement-breakpoint

DELETE FROM "automation_rules_engine_definition_column"
WHERE "action_type_id" IN (
  SELECT "t"."id"
  FROM "automation_rules_engine_action_type" AS "t"
  INNER JOIN "automation_rules_engine_entity" AS "e" ON "e"."id" = "t"."entity_id"
  WHERE "t"."code" = 'MOVE_TO_STATE'
    AND "e"."entity_type" = 'BusinessPartnerPortalPurchaseInvoiceHeader'
);
--> statement-breakpoint

DELETE FROM "automation_rules_engine_action"
WHERE "action_type_id" IN (
  SELECT "t"."id"
  FROM "automation_rules_engine_action_type" AS "t"
  INNER JOIN "automation_rules_engine_entity" AS "e" ON "e"."id" = "t"."entity_id"
  WHERE "t"."code" = 'MOVE_TO_STATE'
    AND "e"."entity_type" = 'BusinessPartnerPortalPurchaseInvoiceHeader'
);
--> statement-breakpoint

DELETE FROM "automation_rules_engine_action_type"
WHERE "code" = 'MOVE_TO_STATE'
  AND "entity_id" IN (
    SELECT "e"."id"
    FROM "automation_rules_engine_entity" AS "e"
    WHERE "e"."entity_type" = 'BusinessPartnerPortalPurchaseInvoiceHeader'
  );
--> statement-breakpoint

-- Field `STATE`, children first: the cells of the decision-table columns that read it, those
-- columns, and the rule conditions that reference it.
DELETE FROM "automation_rules_engine_definition_cell"
WHERE "column_id" IN (
  SELECT "col"."id"
  FROM "automation_rules_engine_definition_column" AS "col"
  WHERE "col"."field_id" IN (
    SELECT "f"."id"
    FROM "automation_rules_engine_field" AS "f"
    INNER JOIN "automation_rules_engine_entity" AS "e" ON "e"."id" = "f"."entity_id"
    WHERE "f"."code" = 'STATE'
      AND "e"."entity_type" = 'BusinessPartnerPortalPurchaseInvoiceHeader'
  )
);
--> statement-breakpoint

DELETE FROM "automation_rules_engine_definition_column"
WHERE "field_id" IN (
  SELECT "f"."id"
  FROM "automation_rules_engine_field" AS "f"
  INNER JOIN "automation_rules_engine_entity" AS "e" ON "e"."id" = "f"."entity_id"
  WHERE "f"."code" = 'STATE'
    AND "e"."entity_type" = 'BusinessPartnerPortalPurchaseInvoiceHeader'
);
--> statement-breakpoint

DELETE FROM "automation_rules_engine_condition"
WHERE "field_id" IN (
  SELECT "f"."id"
  FROM "automation_rules_engine_field" AS "f"
  INNER JOIN "automation_rules_engine_entity" AS "e" ON "e"."id" = "f"."entity_id"
  WHERE "f"."code" = 'STATE'
    AND "e"."entity_type" = 'BusinessPartnerPortalPurchaseInvoiceHeader'
);
--> statement-breakpoint

DELETE FROM "automation_rules_engine_field"
WHERE "code" = 'STATE'
  AND "entity_id" IN (
    SELECT "e"."id"
    FROM "automation_rules_engine_entity" AS "e"
    WHERE "e"."entity_type" = 'BusinessPartnerPortalPurchaseInvoiceHeader'
  );
