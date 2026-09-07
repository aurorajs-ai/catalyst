## 1. Descubrimiento (bloquea a la subtarea de `sap-integration`)

- [ ] 1.1 Ejecutar en modo lectura, contra la base de datos de desarrollo, la consulta de catálogo de
      design.md D5, y anotar en la subtarea de `sap-integration` los cuatro tipos
      `enum_sap_integration_*` con la tabla y la columna que cada uno respalda (o "huérfano" si
      ninguna columna lo usa). Verificación: el inventario de design.md queda completo, con las diez
      filas resueltas y ninguna celda "por descubrir".

## 2. `tools` — primera migración de la cadena

- [ ] 2.1 Crear `backend/src/database/migrations/drizzle/<timestamp>_normalize-tools-native-enums/migration.sql`
      con el bloque `DO $$` de design.md D4 para `tools_key_value.type` y `tools_procedure.type`, más
      el `DROP TYPE IF EXISTS` de `enum_tools_key_value_type` y `enum_tools_procedure_type`.
      Verificación: cada bloque cualifica por `nspname = 'public'`, guarda por `t.typtype = 'e'` y
      ningún `DROP TYPE` lleva `CASCADE`.
- [ ] 2.2 Añadir el `snapshot.json` de esa carpeta copiando el de la carpeta anterior con `id` nuevo
      y `prevIds` reencadenado (design.md D2). Verificación: `pnpm db:check` termina con exit 0.
- [ ] 2.3 Responder la open question de design.md sobre si `drizzle-kit` tolera una carpeta sin
      `snapshot.json`: quitar el snapshot, ejecutar `pnpm db:check`, restaurarlo, y anotar el
      resultado en design.md. Verificación: design.md ya no lista esa pregunta como abierta.
- [ ] 2.4 Ejecutar `pnpm --filter aurora-back test drizzle`. Verificación: la suite pasa en verde.

## 3. `northwind`

- [ ] 3.1 Crear la migración de `northwind_shipment.status` y el `DROP TYPE` de
      `enum_northwind_shipment_status`, con su `snapshot.json` encadenado al de `tools`. Verificación:
      `pnpm db:check` exit 0 y `pnpm --filter aurora-back test drizzle` en verde.

## 4. `sap-integration`

- [ ] 4.1 Crear la migración de `sap_integration_sap_event_log.status` (con su `SET DEFAULT
      'RECEIVED'` repuesto), `sap_integration_sap_sync_error.source` y
      `sap_integration_sap_sync_error.stage`, más el cuarto tipo que resuelva la tarea 1.1, y los
      `DROP TYPE` correspondientes. Verificación: `pnpm db:check` exit 0 y
      `pnpm --filter aurora-back test drizzle` en verde.

## 5. `iam`

- [ ] 5.1 Crear la migración de `iam_account.type` y el `DROP TYPE` de `enum_iam_account_type`, con
      su `snapshot.json` encadenado. Verificación: `pnpm db:check` exit 0 y
      `pnpm --filter aurora-back test drizzle` en verde.

## 6. `o-auth` — última de la cadena, la de mayor coste de lock

- [ ] 6.1 Crear la migración de `o_auth_credential.grant_type` y `o_auth_client.grant_type`, más el
      `DROP TYPE` de `enum_o_auth_credential_grant_type` y `enum_o_auth_client_grant_type`.
      Verificación: `pnpm db:check` exit 0 y `pnpm --filter aurora-back test drizzle` en verde.
- [ ] 6.2 Medir el número de filas de `o_auth_credential` en la base de datos de desarrollo y anotar
      la estimación de duración del lock en la descripción del PR. Verificación: el PR indica el
      tamaño de la tabla y la ventana recomendada para aplicar la migración.

## 7. Documentación

- [ ] 7.1 Retirar del README de migraciones la sección que describe la divergencia de ENUM nativos,
      una vez convertidas las diez columnas. Verificación: el README no menciona ningún ENUM nativo
      como estado pendiente.

## 8. Verificación

- [ ] 8.1 SPEC CONFORMITY en contexto FRESCO, por un verificador de solo lectura (Read/Grep/Glob más
      Bash para tests acotados), NUNCA por quien implementó. Recorre cada requisito y cada escenario
      del delta spec y lo clasifica como implementado, parcial o ausente, citando `fichero:línea`.
      Las casillas marcadas de este fichero no cuentan como evidencia. Verificación: todo requisito
      queda como implementado; cualquier parcial o ausente vuelve a implementación antes de 8.2.
- [ ] 8.2 `/security-review` en contexto FRESCO sobre el diff acumulado. Dispara porque la conversión
      alcanza `o_auth_credential.grant_type`, `o_auth_client.grant_type` e `iam_account.type` — la
      superficie de autenticación y autorización. Verificación: los hallazgos confirmados quedan
      corregidos antes de 8.3.
- [ ] 8.3 `judgment-day` en contexto FRESCO (revisión doble a ciegas → corrección → re-juicio), por
      ser un cambio Complex. Verificación: veredicto sin hallazgos bloqueantes pendientes.
