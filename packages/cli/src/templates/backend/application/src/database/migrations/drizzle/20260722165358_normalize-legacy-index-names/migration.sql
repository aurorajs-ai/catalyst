-- Reconciliación de nombres de índice legacy (change: normalize-legacy-index-names).
-- El snapshot de drizzle-kit arrastraba nombres DESNUDOS (row_id_key, code_key, *_idx)
-- que colisionan entre tablas y NUNCA existieron en la BD real: el baseline se STAMPEA
-- (se marca aplicado sin ejecutar) sobre el esquema legacy de Aurora, cuyos índices ya
-- vienen prefijados <tabla>_<campo>. Los schema.ts se han corregido a esos nombres reales
-- (verificados por introspección de la BD); drizzle genera aquí los RENAME desde el nombre
-- desnudo del snapshot. Se envuelven en un guard idempotente: renombra SÓLO si el nombre
-- desnudo existe Y el destino aún no existe. Sobre toda BD real (nombres ya prefijados) es
-- un NO-OP; el valor real de esta migración es alinear el SNAPSHOT con la realidad.
--
-- Alcance de la garantía: esto NO afirma que la cadena entera construya una BD desde cero
-- (el baseline emite 27 'CREATE UNIQUE INDEX "row_id_key"', imposible en un esquema Postgres
-- — limitación PREEXISTENTE del baseline, ajena a este cambio). La garantía es: idempotente
-- y no destructiva sobre cualquier BD ya migrada/stampeada. Antes de desplegar a un entorno
-- cuyos nombres reales no se hayan introspeccionado, confirmar que coinciden con <tabla>_<campo>.

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'dashboard_layout' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'dashboard_layout' AND indexname = 'dashboard_layout_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "dashboard_layout_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'dashboard_layout_item' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'dashboard_layout_item' AND indexname = 'dashboard_layout_item_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "dashboard_layout_item_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'hub_app' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'hub_app' AND indexname = 'hub_app_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "hub_app_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'hub_app' AND indexname = 'code_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'hub_app' AND indexname = 'hub_app_code') THEN
    ALTER INDEX public."code_key" RENAME TO "hub_app_code";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'hub_app' AND indexname = 'application_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'hub_app' AND indexname = 'hub_app_application_id') THEN
    ALTER INDEX public."application_id_key" RENAME TO "hub_app_application_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_account' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_account' AND indexname = 'iam_account_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "iam_account_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_account' AND indexname = 'code_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_account' AND indexname = 'iam_account_code') THEN
    ALTER INDEX public."code_key" RENAME TO "iam_account_code";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_account' AND indexname = 'email_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_account' AND indexname = 'iam_account_email') THEN
    ALTER INDEX public."email_key" RENAME TO "iam_account_email";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_account' AND indexname = 'username_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_account' AND indexname = 'iam_account_username') THEN
    ALTER INDEX public."username_key" RENAME TO "iam_account_username";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_account' AND indexname = 'tags_idx')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_account' AND indexname = 'iam_account_tags') THEN
    ALTER INDEX public."tags_idx" RENAME TO "iam_account_tags";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_permission' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_permission' AND indexname = 'iam_permission_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "iam_permission_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_permission' AND indexname = 'name_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_permission' AND indexname = 'iam_permission_name') THEN
    ALTER INDEX public."name_key" RENAME TO "iam_permission_name";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_permission' AND indexname = 'bounded_context_id_idx')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_permission' AND indexname = 'iam_permission_bounded_context_id') THEN
    ALTER INDEX public."bounded_context_id_idx" RENAME TO "iam_permission_bounded_context_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_role' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_role' AND indexname = 'iam_role_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "iam_role_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_role' AND indexname = 'code_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_role' AND indexname = 'iam_role_code') THEN
    ALTER INDEX public."code_key" RENAME TO "iam_role_code";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_user' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_user' AND indexname = 'iam_user_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "iam_user_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_bounded_context' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_bounded_context' AND indexname = 'iam_bounded_context_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "iam_bounded_context_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_bounded_context' AND indexname = 'root_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_bounded_context' AND indexname = 'iam_bounded_context_root') THEN
    ALTER INDEX public."root_key" RENAME TO "iam_bounded_context_root";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_tenant' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_tenant' AND indexname = 'iam_tenant_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "iam_tenant_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_tenant' AND indexname = 'code_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'iam_tenant' AND indexname = 'iam_tenant_code') THEN
    ALTER INDEX public."code_key" RENAME TO "iam_tenant_code";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_application' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_application' AND indexname = 'o_auth_application_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "o_auth_application_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_application' AND indexname = 'code_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_application' AND indexname = 'o_auth_application_code') THEN
    ALTER INDEX public."code_key" RENAME TO "o_auth_application_code";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_authorization_code' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_authorization_code' AND indexname = 'o_auth_authorization_code_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "o_auth_authorization_code_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_authorization_code' AND indexname = 'code_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_authorization_code' AND indexname = 'o_auth_authorization_code_code') THEN
    ALTER INDEX public."code_key" RENAME TO "o_auth_authorization_code_code";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_authorization_code' AND indexname = 'client_id_idx')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_authorization_code' AND indexname = 'o_auth_authorization_code_client_id') THEN
    ALTER INDEX public."client_id_idx" RENAME TO "o_auth_authorization_code_client_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_authorization_code' AND indexname = 'account_id_idx')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_authorization_code' AND indexname = 'o_auth_authorization_code_account_id') THEN
    ALTER INDEX public."account_id_idx" RENAME TO "o_auth_authorization_code_account_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_refresh_token' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_refresh_token' AND indexname = 'o_auth_refresh_token_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "o_auth_refresh_token_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_refresh_token' AND indexname = 'access_token_id_idx')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_refresh_token' AND indexname = 'o_auth_refresh_token_access_token_id') THEN
    ALTER INDEX public."access_token_id_idx" RENAME TO "o_auth_refresh_token_access_token_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_access_token' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_access_token' AND indexname = 'o_auth_access_token_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "o_auth_access_token_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_access_token' AND indexname = 'client_id_idx')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_access_token' AND indexname = 'o_auth_access_token_client_id') THEN
    ALTER INDEX public."client_id_idx" RENAME TO "o_auth_access_token_client_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_credential' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_credential' AND indexname = 'o_auth_credential_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "o_auth_credential_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_credential' AND indexname = 'grant_type_idx')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_credential' AND indexname = 'o_auth_credential_grant_type') THEN
    ALTER INDEX public."grant_type_idx" RENAME TO "o_auth_credential_grant_type";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_credential' AND indexname = 'account_id_idx')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_credential' AND indexname = 'o_auth_credential_account_id') THEN
    ALTER INDEX public."account_id_idx" RENAME TO "o_auth_credential_account_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_credential' AND indexname = 'ip_address_idx')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_credential' AND indexname = 'o_auth_credential_ip_address') THEN
    ALTER INDEX public."ip_address_idx" RENAME TO "o_auth_credential_ip_address";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_credential' AND indexname = 'created_at_idx')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_credential' AND indexname = 'o_auth_credential_created_at') THEN
    ALTER INDEX public."created_at_idx" RENAME TO "o_auth_credential_created_at";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_client' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_client' AND indexname = 'o_auth_client_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "o_auth_client_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_scope' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_scope' AND indexname = 'o_auth_scope_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "o_auth_scope_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_scope' AND indexname = 'code_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'o_auth_scope' AND indexname = 'o_auth_scope_code') THEN
    ALTER INDEX public."code_key" RENAME TO "o_auth_scope_code";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'reporting_report' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'reporting_report' AND indexname = 'reporting_report_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "reporting_report_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'reporting_report' AND indexname = 'definition_key_idx')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'reporting_report' AND indexname = 'reporting_report_definition_key') THEN
    ALTER INDEX public."definition_key_idx" RENAME TO "reporting_report_definition_key";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'reporting_report' AND indexname = 'category_id_idx')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'reporting_report' AND indexname = 'reporting_report_category_id') THEN
    ALTER INDEX public."category_id_idx" RENAME TO "reporting_report_category_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'reporting_report' AND indexname = 'account_id_idx')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'reporting_report' AND indexname = 'reporting_report_account_id') THEN
    ALTER INDEX public."account_id_idx" RENAME TO "reporting_report_account_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'reporting_report' AND indexname = 'tenant_id_idx')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'reporting_report' AND indexname = 'reporting_report_tenant_id') THEN
    ALTER INDEX public."tenant_id_idx" RENAME TO "reporting_report_tenant_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'reporting_report_category' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'reporting_report_category' AND indexname = 'reporting_report_category_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "reporting_report_category_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'reporting_report_category' AND indexname = 'name_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'reporting_report_category' AND indexname = 'reporting_report_category_name') THEN
    ALTER INDEX public."name_key" RENAME TO "reporting_report_category_name";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'tools_migration' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'tools_migration' AND indexname = 'tools_migration_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "tools_migration_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'tools_migration' AND indexname = 'name_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'tools_migration' AND indexname = 'tools_migration_name_unique') THEN
    ALTER INDEX public."name_key" RENAME TO "tools_migration_name_unique";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'tools_key_value' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'tools_key_value' AND indexname = 'tools_key_value_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "tools_key_value_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'tools_key_value' AND indexname = 'key_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'tools_key_value' AND indexname = 'tools_key_value_key') THEN
    ALTER INDEX public."key_key" RENAME TO "tools_key_value_key";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'tools_procedure' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'tools_procedure' AND indexname = 'tools_procedure_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "tools_procedure_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'tools_procedure' AND indexname = 'version_idx')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'tools_procedure' AND indexname = 'tools_procedure_version') THEN
    ALTER INDEX public."version_idx" RENAME TO "tools_procedure_version";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'sap_integration_sap_sync_error' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'sap_integration_sap_sync_error' AND indexname = 'sap_integration_sap_sync_error_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "sap_integration_sap_sync_error_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'sap_integration_sap_sync_error' AND indexname = 'source_idx')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'sap_integration_sap_sync_error' AND indexname = 'sap_integration_sap_sync_error_source') THEN
    ALTER INDEX public."source_idx" RENAME TO "sap_integration_sap_sync_error_source";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'sap_integration_sap_sync_error' AND indexname = 'entity_type_idx')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'sap_integration_sap_sync_error' AND indexname = 'sap_integration_sap_sync_error_entity_type') THEN
    ALTER INDEX public."entity_type_idx" RENAME TO "sap_integration_sap_sync_error_entity_type";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'sap_integration_sap_event_log' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'sap_integration_sap_event_log' AND indexname = 'sap_integration_sap_event_log_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "sap_integration_sap_event_log_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'sap_integration_sap_event_log' AND indexname = 'event_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'sap_integration_sap_event_log' AND indexname = 'sap_integration_sap_event_log_event_id') THEN
    ALTER INDEX public."event_id_key" RENAME TO "sap_integration_sap_event_log_event_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'sap_integration_sap_event_log' AND indexname = 'status_idx')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'sap_integration_sap_event_log' AND indexname = 'sap_integration_sap_event_log_status') THEN
    ALTER INDEX public."status_idx" RENAME TO "sap_integration_sap_event_log_status";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'sap_integration_sap_sync_state' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'sap_integration_sap_sync_state' AND indexname = 'sap_integration_sap_sync_state_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "sap_integration_sap_sync_state_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'sap_integration_sap_sync_state' AND indexname = 'connection_id_idx')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'sap_integration_sap_sync_state' AND indexname = 'sap_integration_sap_sync_state_connection_id') THEN
    ALTER INDEX public."connection_id_idx" RENAME TO "sap_integration_sap_sync_state_connection_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'sap_integration_sap_sync_state' AND indexname = 'entity_type_idx')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'sap_integration_sap_sync_state' AND indexname = 'sap_integration_sap_sync_state_entity_type') THEN
    ALTER INDEX public."entity_type_idx" RENAME TO "sap_integration_sap_sync_state_entity_type";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'northwind_shipment' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'northwind_shipment' AND indexname = 'northwind_shipment_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "northwind_shipment_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'northwind_shipment' AND indexname = 'executed_at_idx')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'northwind_shipment' AND indexname = 'northwind_shipment_executed_at') THEN
    ALTER INDEX public."executed_at_idx" RENAME TO "northwind_shipment_executed_at";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'northwind_shipment' AND indexname = 'status_idx')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'northwind_shipment' AND indexname = 'northwind_shipment_status') THEN
    ALTER INDEX public."status_idx" RENAME TO "northwind_shipment_status";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'partner_partner_replica' AND indexname = 'row_id_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'partner_partner_replica' AND indexname = 'partner_partner_replica_row_id') THEN
    ALTER INDEX public."row_id_key" RENAME TO "partner_partner_replica_row_id";
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'partner_partner_replica' AND indexname = 'business_partner_key')
     AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'partner_partner_replica' AND indexname = 'partner_partner_replica_business_partner') THEN
    ALTER INDEX public."business_partner_key" RENAME TO "partner_partner_replica_business_partner";
  END IF;
END $$;
