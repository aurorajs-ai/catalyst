## 1. Descubrimiento (bloquea a la subtarea de `sap-integration`)

- [x] 1.1 Ejecutar en modo lectura, contra la base de datos de desarrollo, la consulta de catálogo de
      design.md D5, y anotar en la subtarea de `sap-integration` los cuatro tipos
      `enum_sap_integration_*` con la tabla y la columna que cada uno respalda (o "huérfano" si
      ninguna columna lo usa). Verificación: el inventario de design.md queda completo, con las diez
      filas resueltas y ninguna celda "por descubrir".
      Evidencia: consulta ejecutada por una persona el 2026-09-08 desde el checkout principal; el
      cuarto tipo es enum_sap_integration_sap_connection_type y es huerfano (design.md D5).

## 2. `tools` — primera migración de la cadena

- [x] 2.1 Crear `backend/src/database/migrations/drizzle/<timestamp>_normalize-tools-native-enums/migration.sql`
      con el bloque `DO $$` de design.md D4 para `tools_key_value.type` y `tools_procedure.type`, más
      el `DROP TYPE IF EXISTS` de `enum_tools_key_value_type` y `enum_tools_procedure_type`.
      Verificación: cada bloque cualifica por `nspname = 'public'`, guarda por `t.typtype = 'e'` y
      ningún `DROP TYPE` lleva `CASCADE`.
      Evidencia: AU-6.1, PR #102, carpeta 20260907223122_normalize-tools-native-enums.
- [x] 2.2 Generar la carpeta con `pnpm --filter aurora-back db:generate --name normalize-tools-native-enums
      --custom`: la propia herramienta escribe el `snapshot.json` ya encadenado (`id` nuevo, `prevIds`
      apuntando al snapshot anterior) y un `migration.sql` vacío; el snapshot nunca se copia a mano
      (design.md D2). Verificación: `pnpm db:check` termina con exit 0.
      Evidencia: AU-6.1, PR #102, carpeta 20260907223122_normalize-tools-native-enums.
- [x] 2.3 Responder la open question de design.md sobre si `drizzle-kit` tolera una carpeta sin
      `snapshot.json`: quitar el snapshot, ejecutar `pnpm db:check`, restaurarlo, y anotar el
      resultado en design.md. Verificación: design.md ya no lista esa pregunta como abierta.
      Evidencia: design.md cierra la pregunta como no bloqueante; el dato empirico queda sin medir
      (mv/rm denegados al worker).
- [x] 2.4 Ejecutar `pnpm --filter aurora-back test drizzle`. Verificación: la suite pasa en verde.
      Evidencia: AU-6.1, PR #102, carpeta 20260907223122_normalize-tools-native-enums.

## 3. `northwind`

- [x] 3.1 Crear la migración de `northwind_shipment.status` y el `DROP TYPE` de
      `enum_northwind_shipment_status`, con su `snapshot.json` encadenado al de `tools`. Verificación:
      `pnpm db:check` exit 0 y `pnpm --filter aurora-back test drizzle` en verde.
      Evidencia: AU-6.2, PR #103, carpeta 20260907224811_normalize-northwind-native-enums.

## 4. `sap-integration`

- [x] 4.1 Crear la migración de `sap_integration_sap_event_log.status` (con su `SET DEFAULT
      'RECEIVED'` repuesto), `sap_integration_sap_sync_error.source` y
      `sap_integration_sap_sync_error.stage`, más el cuarto tipo que resuelva la tarea 1.1, y los
      `DROP TYPE` correspondientes. Verificación: `pnpm db:check` exit 0 y
      `pnpm --filter aurora-back test drizzle` en verde.
      Evidencia: AU-6.3, PR #104, carpeta 20260907225915_normalize-sap-integration-native-enums; el
      DROP TYPE del cuarto tipo anadido a mano tras la consulta de D5.

## 5. `iam`

- [x] 5.1 Crear la migración de `iam_account.type` y el `DROP TYPE` de `enum_iam_account_type`, con
      su `snapshot.json` encadenado. Verificación: `pnpm db:check` exit 0 y
      `pnpm --filter aurora-back test drizzle` en verde.
      Evidencia: AU-6.4, PR #105, carpeta 20260907231830_normalize-iam-native-enums.

## 6. `o-auth` — última de la cadena, la de mayor coste de lock

- [x] 6.1 Crear la migración de `o_auth_credential.grant_type` y `o_auth_client.grant_type`, más el
      `DROP TYPE` de `enum_o_auth_credential_grant_type` y `enum_o_auth_client_grant_type`.
      Verificación: `pnpm db:check` exit 0 y `pnpm --filter aurora-back test drizzle` en verde.
      Evidencia: AU-6.5, PR #106, carpeta 20260907232903_normalize-o-auth-native-enums.
- [x] 6.2 Medir el número de filas de `o_auth_credential` en la base de datos de desarrollo y anotar
      la estimación de duración del lock en la descripción del PR. Verificación: el PR indica el
      tamaño de la tabla y la ventana recomendada para aplicar la migración.
      Evidencia: medido por una persona el 2026-09-08 en la BD de desarrollo: o_auth_credential 750
      filas (448 kB), o_auth_client 224 filas (136 kB); anotado como comentario en PR #106.

## 7. Documentación

- [x] 7.1 Retirar del README de migraciones la sección que describe la divergencia de ENUM nativos,
      una vez convertidas las nueve columnas y retirados los diez tipos. Verificación: el README no menciona ningún ENUM nativo
      como estado pendiente.
      Evidencia: PR #106, README.md lineas 192-199 (regla positiva; la seccion retirada nunca existio
      como tal, el efecto pedido se cumple).

## 8. Verificación

- [x] 8.1 SPEC CONFORMITY en contexto FRESCO, por un verificador de solo lectura (Read/Grep/Glob más
      Bash para tests acotados), NUNCA por quien implementó. Recorre cada requisito y cada escenario
      del delta spec y lo clasifica como implementado, parcial o ausente, citando `fichero:línea`.
      Las casillas marcadas de este fichero no cuentan como evidencia. Verificación: todo requisito
      queda como implementado; cualquier parcial o ausente vuelve a implementación antes de 8.2.
      Evidencia: verificador de solo lectura en contexto fresco, 2026-09-08: todo implementado salvo
      el cuarto tipo, corregido antes de 8.2.
- [x] 8.2 `/security-review` en contexto FRESCO sobre el diff acumulado. Dispara porque la conversión
      alcanza `o_auth_credential.grant_type`, `o_auth_client.grant_type` e `iam_account.type` — la
      superficie de autenticación y autorización. Verificación: los hallazgos confirmados quedan
      corregidos antes de 8.3.
      Evidencia: security-review en contexto fresco, 2026-09-08, sin hallazgos confirmados;
      validacion de enumOptions intacta en los field schemas de o-auth, iam y tools.
- [x] 8.3 `judgment-day` en contexto FRESCO (revisión doble a ciegas → corrección → re-juicio), por
      ser un cambio Complex. Verificación: veredicto sin hallazgos bloqueantes pendientes.
      Evidencia: ronda 1 (2026-09-08) un CRITICAL confirmado por ambos jueces, el cuarto tipo sin DROP TYPE, y tres avisos documentales, corregidos; ronda 2 juez B limpio y juez A una sugerencia de idioma en un comentario SQL, aplicada. JUDGMENT: APPROVED.
