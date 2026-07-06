CREATE TABLE "dashboard_layout_item" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"layout_id" uuid NOT NULL,
	"widget_id" varchar(128) NOT NULL,
	"x" smallint NOT NULL,
	"y" smallint NOT NULL,
	"cols" smallint NOT NULL,
	"rows" smallint NOT NULL,
	"sort" smallint,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "dashboard_layout" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"account_id" uuid,
	"role_id" uuid,
	"name" varchar(128),
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "hub_app_account" (
	"app_id" uuid,
	"account_id" uuid,
	"is_favorite" boolean DEFAULT false NOT NULL,
	"x" smallint,
	"y" smallint,
	CONSTRAINT "hub_app_account_pkey" PRIMARY KEY("app_id","account_id")
);
--> statement-breakpoint
CREATE TABLE "hub_app" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"code" varchar(64) NOT NULL,
	"name" varchar(128) NOT NULL,
	"description" text,
	"url" varchar(2046) NOT NULL,
	"icon" varchar(2046),
	"color" varchar(8),
	"sort" smallint,
	"application_id" uuid NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "iam_account" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"type" varchar NOT NULL,
	"code" varchar(64),
	"email" varchar(128),
	"username" varchar(128) NOT NULL,
	"is_active" boolean DEFAULT false NOT NULL,
	"client_id" uuid NOT NULL,
	"tags" varchar(255)[],
	"scopes" varchar(255)[],
	"d_application_codes" varchar(255)[] NOT NULL,
	"d_permissions" jsonb NOT NULL,
	"d_tenants" uuid[] NOT NULL,
	"meta" jsonb,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "iam_bounded_context" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"name" varchar(128) NOT NULL,
	"root" varchar(64) NOT NULL,
	"sort" smallint,
	"is_active" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "iam_permission_role" (
	"permission_id" uuid,
	"role_id" uuid,
	CONSTRAINT "iam_permission_role_pkey" PRIMARY KEY("permission_id","role_id")
);
--> statement-breakpoint
CREATE TABLE "iam_permission" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"name" varchar(128) NOT NULL,
	"bounded_context_id" uuid NOT NULL,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "iam_role_account" (
	"role_id" uuid,
	"account_id" uuid,
	CONSTRAINT "iam_role_account_pkey" PRIMARY KEY("role_id","account_id")
);
--> statement-breakpoint
CREATE TABLE "iam_role" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"name" varchar(128) NOT NULL,
	"code" varchar(64),
	"default_redirection" varchar(2046),
	"has_hidden_vertical_navigation" boolean DEFAULT false,
	"is_master" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "iam_tag" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"name" varchar(64) NOT NULL,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "iam_tenant_account" (
	"tenant_id" uuid,
	"account_id" uuid,
	CONSTRAINT "iam_tenant_account_pkey" PRIMARY KEY("tenant_id","account_id")
);
--> statement-breakpoint
CREATE TABLE "iam_tenant" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"parent_id" uuid,
	"name" varchar(128) NOT NULL,
	"code" varchar(64),
	"logo" jsonb,
	"is_active" boolean DEFAULT false NOT NULL,
	"meta" jsonb,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "iam_user" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"account_id" uuid NOT NULL,
	"name" varchar(128) NOT NULL,
	"surname" varchar(255),
	"avatar" varchar(255),
	"mobile" varchar(64),
	"lang_id" uuid,
	"password" varchar(255) NOT NULL,
	"is_two_factor_authentication_enabled" boolean DEFAULT false NOT NULL,
	"two_factor_authentication_secret" varchar(32),
	"remember_token" varchar(255),
	"meta" jsonb,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "northwind_shipment" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"executed_at" timestamp with time zone NOT NULL,
	"status" varchar NOT NULL,
	"attempt_number" integer DEFAULT 1 NOT NULL,
	"payload" json,
	"response" text,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "o_auth_access_token" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"client_id" uuid NOT NULL,
	"account_id" uuid,
	"token" text NOT NULL,
	"name" varchar(128),
	"is_revoked" boolean DEFAULT false NOT NULL,
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "o_auth_application_client" (
	"application_id" uuid,
	"client_id" uuid,
	CONSTRAINT "o_auth_application_client_pkey" PRIMARY KEY("application_id","client_id")
);
--> statement-breakpoint
CREATE TABLE "o_auth_application" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"code" varchar(64) NOT NULL,
	"name" varchar(128) NOT NULL,
	"secret" varchar(255) NOT NULL,
	"is_master" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "o_auth_authorization_code" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"code" varchar(64) NOT NULL,
	"client_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"redirect_uri" varchar(2046) NOT NULL,
	"scopes" json,
	"code_challenge" varchar(128),
	"code_challenge_method" varchar(16),
	"expires_at" timestamp with time zone NOT NULL,
	"is_used" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "o_auth_client" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"grant_type" varchar NOT NULL,
	"scope_options" varchar(255)[],
	"name" varchar(128) NOT NULL,
	"is_master" boolean DEFAULT false NOT NULL,
	"auth_url" varchar(2046),
	"redirect" varchar(2046),
	"access_token_lifetime_seconds" integer,
	"refresh_token_lifetime_seconds" integer,
	"is_active" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "o_auth_credential" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"grant_type" varchar NOT NULL,
	"account_id" uuid NOT NULL,
	"access_token_id" uuid,
	"refresh_token_id" uuid,
	"ip_address" varchar(45),
	"user_agent" varchar(255),
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "o_auth_refresh_token" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"access_token_id" uuid NOT NULL,
	"token" text NOT NULL,
	"is_revoked" boolean DEFAULT false NOT NULL,
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "o_auth_scope" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"code" varchar(64) NOT NULL,
	"name" varchar(128) NOT NULL,
	"role_ids" uuid[],
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "partner_partner_replica" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"business_partner" varchar(10) NOT NULL,
	"name" varchar(255),
	"active" boolean DEFAULT true NOT NULL,
	"address_city" varchar(128),
	"address_country" varchar(3),
	"synced_at" timestamp with time zone,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "reporting_report_category" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"name" varchar(128) NOT NULL,
	"color" varchar(8) NOT NULL,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "reporting_report_favorite" (
	"report_id" uuid,
	"account_id" uuid,
	"is_favorite" boolean DEFAULT true NOT NULL,
	CONSTRAINT "reporting_report_favorite_pkey" PRIMARY KEY("report_id","account_id")
);
--> statement-breakpoint
CREATE TABLE "reporting_report" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"definition_key" varchar(128) NOT NULL,
	"name" varchar(256) NOT NULL,
	"description" text,
	"category_id" uuid NOT NULL,
	"owner" varchar(128),
	"update_frequency" varchar(64),
	"selection" json NOT NULL,
	"is_system" boolean DEFAULT false NOT NULL,
	"account_id" uuid,
	"visibility" varchar(16) DEFAULT 'public' NOT NULL,
	"tenant_id" uuid,
	"last_run_at" timestamp with time zone,
	"last_row_count" integer,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "sap_integration_sap_event_log" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"event_id" varchar(128) NOT NULL,
	"type" varchar(255) NOT NULL,
	"time" timestamp with time zone NOT NULL,
	"source" varchar(510) NOT NULL,
	"payload" json,
	"status" varchar DEFAULT 'RECEIVED' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_attempt_at" timestamp with time zone,
	"connection_id" varchar(64),
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "sap_integration_sap_sync_error" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"source" varchar NOT NULL,
	"entity_type" varchar(128) NOT NULL,
	"entity_key" varchar(255),
	"stage" varchar NOT NULL,
	"error_message" text NOT NULL,
	"payload" json,
	"event_id" varchar(128),
	"connection_id" varchar(64),
	"occurred_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "sap_integration_sap_sync_state" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"connection_id" varchar(64),
	"entity_type" varchar(128) NOT NULL,
	"last_sync_at" timestamp with time zone,
	"processed_count" integer DEFAULT 0 NOT NULL,
	"failed_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "tools_key_value" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"key" varchar(64) NOT NULL,
	"type" varchar NOT NULL,
	"value" text,
	"is_cached" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"description" text,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "tools_migration" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"name" varchar(128) NOT NULL,
	"is_active" boolean DEFAULT false NOT NULL,
	"is_executed" boolean DEFAULT false NOT NULL,
	"up_script" text,
	"down_script" text,
	"execution_order" smallint,
	"executed_at" timestamp with time zone,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "tools_procedure" (
	"id" uuid PRIMARY KEY,
	"row_id" bigint NOT NULL,
	"name" varchar(128) NOT NULL,
	"type" varchar NOT NULL,
	"version" integer NOT NULL,
	"is_active" boolean DEFAULT false NOT NULL,
	"is_executed" boolean DEFAULT false NOT NULL,
	"is_updated" boolean DEFAULT false NOT NULL,
	"up_script" text,
	"down_script" text,
	"sort" smallint,
	"hash" varchar(64),
	"executed_at" timestamp with time zone,
	"checked_at" timestamp with time zone,
	"created_at" timestamp with time zone,
	"updated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "dashboard_layout_item" ("row_id");--> statement-breakpoint
CREATE INDEX "dashboard_layout_item_layout_id" ON "dashboard_layout_item" ("layout_id");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "dashboard_layout" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "dashboard_layout_account_id_unique" ON "dashboard_layout" ("account_id") WHERE role_id IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "hub_app" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "code_key" ON "hub_app" ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "application_id_key" ON "hub_app" ("application_id");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "iam_account" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "code_key" ON "iam_account" ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "email_key" ON "iam_account" ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "username_key" ON "iam_account" ("username");--> statement-breakpoint
CREATE INDEX "tags_idx" ON "iam_account" USING GIN ("tags");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "iam_bounded_context" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "root_key" ON "iam_bounded_context" ("root");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "iam_permission" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "name_key" ON "iam_permission" ("name");--> statement-breakpoint
CREATE INDEX "bounded_context_id_idx" ON "iam_permission" ("bounded_context_id");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "iam_role" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "code_key" ON "iam_role" ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "iam_tag" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "name_key" ON "iam_tag" ("name");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "iam_tenant" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "code_key" ON "iam_tenant" ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "iam_user" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "northwind_shipment" ("row_id");--> statement-breakpoint
CREATE INDEX "executed_at_idx" ON "northwind_shipment" ("executed_at");--> statement-breakpoint
CREATE INDEX "status_idx" ON "northwind_shipment" ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "o_auth_access_token" ("row_id");--> statement-breakpoint
CREATE INDEX "client_id_idx" ON "o_auth_access_token" ("client_id");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "o_auth_application" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "code_key" ON "o_auth_application" ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "o_auth_authorization_code" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "code_key" ON "o_auth_authorization_code" ("code");--> statement-breakpoint
CREATE INDEX "client_id_idx" ON "o_auth_authorization_code" ("client_id");--> statement-breakpoint
CREATE INDEX "account_id_idx" ON "o_auth_authorization_code" ("account_id");--> statement-breakpoint
CREATE INDEX "o_auth_auth_code_expires_at" ON "o_auth_authorization_code" ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "o_auth_client" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "o_auth_credential" ("row_id");--> statement-breakpoint
CREATE INDEX "grant_type_idx" ON "o_auth_credential" ("grant_type");--> statement-breakpoint
CREATE INDEX "account_id_idx" ON "o_auth_credential" ("account_id");--> statement-breakpoint
CREATE INDEX "ip_address_idx" ON "o_auth_credential" ("ip_address");--> statement-breakpoint
CREATE INDEX "created_at_idx" ON "o_auth_credential" ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "o_auth_refresh_token" ("row_id");--> statement-breakpoint
CREATE INDEX "access_token_id_idx" ON "o_auth_refresh_token" ("access_token_id");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "o_auth_scope" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "code_key" ON "o_auth_scope" ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "partner_partner_replica" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "business_partner_key" ON "partner_partner_replica" ("business_partner");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "reporting_report_category" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "name_key" ON "reporting_report_category" ("name");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "reporting_report" ("row_id");--> statement-breakpoint
CREATE INDEX "definition_key_idx" ON "reporting_report" ("definition_key");--> statement-breakpoint
CREATE INDEX "category_id_idx" ON "reporting_report" ("category_id");--> statement-breakpoint
CREATE INDEX "account_id_idx" ON "reporting_report" ("account_id");--> statement-breakpoint
CREATE INDEX "tenant_id_idx" ON "reporting_report" ("tenant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "sap_integration_sap_event_log" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "event_id_key" ON "sap_integration_sap_event_log" ("event_id");--> statement-breakpoint
CREATE INDEX "status_idx" ON "sap_integration_sap_event_log" ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "sap_integration_sap_sync_error" ("row_id");--> statement-breakpoint
CREATE INDEX "source_idx" ON "sap_integration_sap_sync_error" ("source");--> statement-breakpoint
CREATE INDEX "entity_type_idx" ON "sap_integration_sap_sync_error" ("entity_type");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "sap_integration_sap_sync_state" ("row_id");--> statement-breakpoint
CREATE INDEX "connection_id_idx" ON "sap_integration_sap_sync_state" ("connection_id");--> statement-breakpoint
CREATE INDEX "entity_type_idx" ON "sap_integration_sap_sync_state" ("entity_type");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "tools_key_value" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "key_key" ON "tools_key_value" ("key");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "tools_migration" ("row_id");--> statement-breakpoint
CREATE UNIQUE INDEX "name_key" ON "tools_migration" ("name");--> statement-breakpoint
CREATE UNIQUE INDEX "row_id_key" ON "tools_procedure" ("row_id");--> statement-breakpoint
CREATE INDEX "version_idx" ON "tools_procedure" ("version");--> statement-breakpoint
ALTER TABLE "dashboard_layout_item" ADD CONSTRAINT "dashboard_layout_item_layout_id_dashboard_layout_id_fkey" FOREIGN KEY ("layout_id") REFERENCES "dashboard_layout"("id");--> statement-breakpoint
ALTER TABLE "iam_user" ADD CONSTRAINT "iam_user_account_id_iam_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "iam_account"("id");