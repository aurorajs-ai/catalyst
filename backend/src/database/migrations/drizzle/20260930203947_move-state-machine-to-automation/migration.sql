ALTER TABLE "tools_state_machine_category" RENAME TO "automation_state_machine_category";--> statement-breakpoint
ALTER TABLE "tools_state_machine_history" RENAME TO "automation_state_machine_history";--> statement-breakpoint
ALTER TABLE "tools_state_machine_machine" RENAME TO "automation_state_machine_machine";--> statement-breakpoint
ALTER TABLE "tools_state_machine_state" RENAME TO "automation_state_machine_state";--> statement-breakpoint
ALTER TABLE "tools_state_machine_transition_role" RENAME TO "automation_state_machine_transition_role";--> statement-breakpoint
ALTER TABLE "tools_state_machine_transition" RENAME TO "automation_state_machine_transition";--> statement-breakpoint
ALTER INDEX "tools_state_machine_category_row_id" RENAME TO "automation_state_machine_category_row_id";--> statement-breakpoint
ALTER INDEX "tools_state_machine_category_machine_id_code" RENAME TO "automation_state_machine_category_machine_id_code";--> statement-breakpoint
ALTER INDEX "tools_state_machine_history_row_id" RENAME TO "automation_state_machine_history_row_id";--> statement-breakpoint
ALTER INDEX "tools_state_machine_history_machine_id" RENAME TO "automation_state_machine_history_machine_id";--> statement-breakpoint
ALTER INDEX "tools_state_machine_history_item_id" RENAME TO "automation_state_machine_history_item_id";--> statement-breakpoint
ALTER INDEX "tools_state_machine_machine_row_id" RENAME TO "automation_state_machine_machine_row_id";--> statement-breakpoint
ALTER INDEX "tools_state_machine_machine_entity_type" RENAME TO "automation_state_machine_machine_entity_type";--> statement-breakpoint
ALTER INDEX "tools_state_machine_state_row_id" RENAME TO "automation_state_machine_state_row_id";--> statement-breakpoint
ALTER INDEX "tools_state_machine_state_machine_id_code" RENAME TO "automation_state_machine_state_machine_id_code";--> statement-breakpoint
ALTER INDEX "tools_state_machine_transition_row_id" RENAME TO "automation_state_machine_transition_row_id";--> statement-breakpoint
ALTER INDEX "tools_state_machine_transition_edge" RENAME TO "automation_state_machine_transition_edge";--> statement-breakpoint
ALTER SEQUENCE IF EXISTS "tools_state_machine_category_row_id_seq" RENAME TO "automation_state_machine_category_row_id_seq";--> statement-breakpoint
ALTER SEQUENCE IF EXISTS "tools_state_machine_history_row_id_seq" RENAME TO "automation_state_machine_history_row_id_seq";--> statement-breakpoint
ALTER SEQUENCE IF EXISTS "tools_state_machine_machine_row_id_seq" RENAME TO "automation_state_machine_machine_row_id_seq";--> statement-breakpoint
ALTER SEQUENCE IF EXISTS "tools_state_machine_state_row_id_seq" RENAME TO "automation_state_machine_state_row_id_seq";--> statement-breakpoint
ALTER SEQUENCE IF EXISTS "tools_state_machine_transition_row_id_seq" RENAME TO "automation_state_machine_transition_row_id_seq";
