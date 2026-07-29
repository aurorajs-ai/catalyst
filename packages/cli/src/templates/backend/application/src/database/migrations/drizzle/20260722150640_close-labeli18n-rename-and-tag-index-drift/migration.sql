ALTER TABLE "tools_custom_field_definition" RENAME COLUMN "label_i_18_n" TO "label_i18n";--> statement-breakpoint
ALTER TABLE "tools_custom_field_definition" RENAME COLUMN "search_text" TO "label_i18n_search_text";--> statement-breakpoint
-- NOTE: los dos `ALTER INDEX "row_id_key"/"name_key" RENAME ...` que drizzle-kit
-- generaba aqui se han eliminado a mano. Eran drift ficticio del snapshot: el
-- baseline registra los indices unique de row_id/name como `row_id_key`/`name_key`
-- (27 y 4 veces respectivamente, imposible en Postgres — nombres unicos por
-- esquema), pero ninguna BD real contiene esos nombres. El baseline se STAMPEA
-- sobre el esquema legacy de Aurora, cuyos indices ya se llaman `iam_tag_row_id`
-- y `iam_tag_name`. El estado destino ya existe en toda BD real, asi que el
-- RENAME fallaba con "relation row_id_key does not exist". El snapshot.json ya
-- refleja los nombres correctos, por lo que no hace falta DDL para estos indices.
ALTER TABLE "tools_custom_field_definition" ALTER COLUMN "translated_locales" SET DATA TYPE varchar(10)[] USING "translated_locales"::varchar(10)[];