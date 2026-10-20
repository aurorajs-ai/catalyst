UPDATE "automation_rules_engine_operator" SET "value_kind" = CASE WHEN "requires_value" THEN 'SINGLE' ELSE 'NONE' END;
