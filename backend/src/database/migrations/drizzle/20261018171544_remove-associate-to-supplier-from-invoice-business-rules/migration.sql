-- Custom SQL migration file, put your code below! --

-- `ASSOCIATE_TO_SUPPLIER` moved to the purchase invoice's own supplier-identification rules entity
-- (`BusinessPartnerPortalPurchaseInvoiceSupplierIdentification`). The registrar never deletes
-- catalog rows, so the business entity (`BusinessPartnerPortalPurchaseInvoiceHeader`) would keep the
-- action type selectable, and any stored rule using it would fail every evaluation with
-- `ACTION_TYPE_NOT_REGISTERED`. Everything below is scoped to that one action type of that one
-- entity: the identification entity's own row (a different entity) is never matched, and on a
-- database without the row every statement deletes nothing.

-- Children first. The decision-table columns of the action type hold cells (`column_id`), and both
-- the columns and the generated rule actions reference the action type with no ON DELETE.
DELETE FROM "automation_rules_engine_definition_cell"
WHERE "column_id" IN (
  SELECT "col"."id"
  FROM "automation_rules_engine_definition_column" AS "col"
  WHERE "col"."action_type_id" IN (
    SELECT "t"."id"
    FROM "automation_rules_engine_action_type" AS "t"
    INNER JOIN "automation_rules_engine_entity" AS "e" ON "e"."id" = "t"."entity_id"
    WHERE "t"."code" = 'ASSOCIATE_TO_SUPPLIER'
      AND "e"."entity_type" = 'BusinessPartnerPortalPurchaseInvoiceHeader'
  )
);
--> statement-breakpoint

DELETE FROM "automation_rules_engine_definition_column"
WHERE "action_type_id" IN (
  SELECT "t"."id"
  FROM "automation_rules_engine_action_type" AS "t"
  INNER JOIN "automation_rules_engine_entity" AS "e" ON "e"."id" = "t"."entity_id"
  WHERE "t"."code" = 'ASSOCIATE_TO_SUPPLIER'
    AND "e"."entity_type" = 'BusinessPartnerPortalPurchaseInvoiceHeader'
);
--> statement-breakpoint

DELETE FROM "automation_rules_engine_action"
WHERE "action_type_id" IN (
  SELECT "t"."id"
  FROM "automation_rules_engine_action_type" AS "t"
  INNER JOIN "automation_rules_engine_entity" AS "e" ON "e"."id" = "t"."entity_id"
  WHERE "t"."code" = 'ASSOCIATE_TO_SUPPLIER'
    AND "e"."entity_type" = 'BusinessPartnerPortalPurchaseInvoiceHeader'
);
--> statement-breakpoint

DELETE FROM "automation_rules_engine_action_type"
WHERE "code" = 'ASSOCIATE_TO_SUPPLIER'
  AND "entity_id" IN (
    SELECT "e"."id"
    FROM "automation_rules_engine_entity" AS "e"
    WHERE "e"."entity_type" = 'BusinessPartnerPortalPurchaseInvoiceHeader'
  );
