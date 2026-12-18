CREATE TABLE "auditing_http_communication" (
	"id" uuid PRIMARY KEY,
	"system" varchar(63) NOT NULL,
	"capture_level" varchar NOT NULL,
	"method" varchar(16) NOT NULL,
	"url" varchar(2046) NOT NULL,
	"status" smallint,
	"duration_ms" integer NOT NULL,
	"error" text,
	"actor_kind" varchar,
	"actor_id" varchar(255),
	"impersonated_by" uuid,
	"tenant_ids" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"correlation_id" varchar(255) NOT NULL,
	"business_key" varchar(255),
	"request_headers" jsonb,
	"response_headers" jsonb,
	"request_body" text,
	"response_body" text,
	"request_body_size" integer,
	"response_body_size" integer,
	"request_body_truncated" boolean DEFAULT false NOT NULL,
	"response_body_truncated" boolean DEFAULT false NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX "auditing_http_communication_system_started" ON "auditing_http_communication" ("system","started_at");--> statement-breakpoint
CREATE INDEX "auditing_http_communication_business_key" ON "auditing_http_communication" ("business_key");--> statement-breakpoint
CREATE INDEX "auditing_http_communication_started_at" ON "auditing_http_communication" ("started_at");--> statement-breakpoint
CREATE INDEX "auditing_http_communication_created_at" ON "auditing_http_communication" ("created_at");