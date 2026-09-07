## Context

Ver `proposal.md` — Why para la motivación. Lo que el diseño necesita del estado actual:

- Los `*.schema.ts` de las diez columnas ya declaran `varchar` **sin longitud**, desde la baseline
  `20260705093120_baseline`. El modelo es correcto; lo que diverge es la base de datos heredada.
- `drizzle-kit generate` diffea los `*.schema.ts` contra el último `snapshot.json`, **nunca** contra
  la base de datos. Por eso esta conversión no produce ningún diff: el modelo no cambia.
- Cada carpeta de `backend/src/database/migrations/drizzle/` contiene `migration.sql` y
  `snapshot.json`. El snapshot lleva `id` (uuid) y `prevIds` (uuid del snapshot anterior): las
  carpetas forman una cadena.
- `migrate()` decide qué aplicar comparando el **nombre de carpeta** contra
  `drizzle.__drizzle_migrations.name`, todo en una transacción.
- Ya existen dos precedentes de SQL escrito a mano en esa carpeta, ambos con guarda idempotente
  sobre el catálogo de Postgres: `20260722165358_normalize-legacy-index-names` (renombra índices
  legacy) y `20260830220002_add-impersonation-credential` (el `ALTER TYPE ... ADD VALUE` que este
  change deja obsoleto).

### Inventario de columnas

Nueve columnas están verificadas contra el código. La décima no: la descripción de la tarea cuenta
**cuatro** tipos `enum_sap_integration_*` en la base de datos, y el BC `sap-integration` solo tiene
**tres** columnas de tipo `enum` en sus YAML. Ver D5 y Open Questions.

| BC | Tabla | Columna | Tipo ENUM (convención Sequelize) | Default en el modelo |
| --- | --- | --- | --- | --- |
| o-auth | `o_auth_credential` | `grant_type` | `enum_o_auth_credential_grant_type` | — |
| o-auth | `o_auth_client` | `grant_type` | `enum_o_auth_client_grant_type` | — |
| iam | `iam_account` | `type` | `enum_iam_account_type` | — |
| northwind | `northwind_shipment` | `status` | `enum_northwind_shipment_status` | — |
| sap-integration | `sap_integration_sap_event_log` | `status` | `enum_sap_integration_sap_event_log_status` | `'RECEIVED'` |
| sap-integration | `sap_integration_sap_sync_error` | `source` | `enum_sap_integration_sap_sync_error_source` | — |
| sap-integration | `sap_integration_sap_sync_error` | `stage` | `enum_sap_integration_sap_sync_error_stage` | — |
| sap-integration | *(pendiente para una persona)* | *(pendiente para una persona)* | `enum_sap_integration_*` (cuarto tipo) | *(pendiente para una persona)* |
| tools | `tools_key_value` | `type` | `enum_tools_key_value_type` | — |
| tools | `tools_procedure` | `type` | `enum_tools_procedure_type` | — |

## Goals / Non-Goals

**Goals:**

- Que el tipo real de las diez columnas sea `varchar`, y que los tipos ENUM huérfanos desaparezcan.
- Que cada migración sea idempotente y aplicable sobre CUALQUIER base de datos del proyecto: la de
  desarrollo heredada, una construida solo desde el historial, o una ya convertida.
- Que la ejecución quede partida por bounded context, revisable y reversible pieza a pieza.

**Non-Goals:**

- Cambiar el conjunto de valores admitidos de ningún campo. La conversión es de TIPO, no de dominio.
- Sustituir el ENUM nativo por un `CHECK` constraint. Ver D3.
- Tocar `*.aurora.yaml`, `*.schema.ts`, código generado o `packages/cli/`.
- Aplicar DDL contra ninguna base de datos compartida. Lo hace una persona al mergear.
- Arreglar la limitación preexistente del baseline sobre una base de datos virgen (nombres de índice
  e identity/defaults). Es otra deuda, documentada aparte en el README.

## Decisions

### D1 — Las migraciones van en el carril de drizzle-kit, no en el de `tools/migrations`

El proyecto tiene dos mecanismos, y el README los reparte así: drizzle-kit para el DDL de esquema
que sale de los `*.schema.ts`; `tools/migrations` (los `.sql` planos de
`backend/src/database/migrations/`) para ALTERs puntuales y migraciones de datos operadas desde el
panel.

Un lector superficial mandaría esto a `tools/migrations`: es un ALTER puntual. **La decisión es
drizzle-kit**, por tres razones:

1. Lo que se está reconciliando ES el esquema respecto del modelo de Drizzle. El journal
   `drizzle.__drizzle_migrations` es el único sitio donde queda registrado, base de datos por base
   de datos, si esa reconciliación ya ocurrió. Una migración de `tools` no deja rastro ahí, así que
   nadie podría responder "¿esta base de datos está convertida?" sin inspeccionar el catálogo a mano.
2. Convergencia automática. Toda base de datos que arranque la app aplica la migración una vez, en
   orden. Una migración de `tools` exige una acción manual por entorno, y el entorno que nadie toca
   se queda divergente para siempre — que es exactamente cómo nació este problema.
3. El precedente de reconciliar la base de datos heredada contra el modelo de Drizzle ya vive en ese
   carril (`20260722165358_normalize-legacy-index-names`), con el mismo patrón de guarda.

Coste aceptado: cada carpeta necesita su propia migración vacía generada con `db:generate --custom`
en lugar de aprovechar un diff de modelo real (D2).

### D2 — Carpeta creada con `db:generate --custom`, nunca con el snapshot copiado a mano

Version anterior de esta decision (descartada tras el intento 1 de AU-6.1): copiar a mano el
`snapshot.json` de la carpeta previa. Se descarta porque el fichero pesa cientos de KB y una copia
via Read/Write de un agente sale truncada — el intento 1 dejo un `snapshot.json` de 167 bytes en vez
de los ~430 KB reales, y la causa no se detecto hasta revisar la carpeta a mano.

El procedimiento correcto usa la propia herramienta:

1. `pnpm --filter aurora-back db:generate --name normalize-<bc>-native-enums --custom`. Aunque no
   haya diff de modelo, la bandera `--custom` le pide a `drizzle-kit` una migracion vacia igual:
   crea `backend/src/database/migrations/drizzle/<timestamp>_normalize-<bc>-native-enums/` con un
   `migration.sql` vacio y un `snapshot.json` ya encadenado por la propia herramienta — `id` nuevo,
   `prevIds` apuntando al `id` de la carpeta anterior, `ddl` identico porque el modelo no cambia.
   `<timestamp>` lo decide `drizzle-kit`, no hace falta calcularlo a mano.
2. Escribir el SQL de D4 **solo** en el `migration.sql` generado. El `snapshot.json` no se toca.
3. Verificacion obligatoria: `pnpm --filter aurora-back db:check` debe terminar en exit 0. Medido el
   2026-09-08 para la subtarea de `tools`: termina sin drift con la carpeta generada asi.

**Consecuencia de sequenciación, la más importante del diseño:** la cadena de snapshots obliga a que
las cinco subtareas se ejecuten **en serie**, no en paralelo. Cada una necesita el `id` del snapshot
que dejó la anterior, y `db:generate` lo lee de la carpeta ya presente en la rama al ejecutarse. Por
eso las subtareas se declaran con dependencia encadenada.

Alternativa descartada: una sola carpeta para los cinco BCs. Elimina la cadena y es técnicamente más
simple, pero la tarea pide una migración por bounded context, y esa partición tiene valor propio: si
la conversión de `o_auth_credential` (la tabla grande) hay que posponerla, las otras cuatro no se
bloquean.

Alternativa descartada: carpeta sin `snapshot.json`. Sigue sin estar verificado si `drizzle-kit`
tolera una carpeta sin snapshot en la cadena, y la pregunta ya no es un Open Question de este
diseño: como el paso 1 de este mismo D2 genera `snapshot.json` siempre, vía `db:generate --custom`,
la respuesta no cambia el procedimiento en ningún caso.

Registro del intento de comprobarlo (subtarea `tools`, AU-6.1, 2026-09-08): quitar el
`snapshot.json` recién generado, ejecutar `pnpm --filter aurora-back db:check`, y restaurarlo
después. El worker headless de esta subtarea no tuvo ninguna herramienta permitida para mover o
borrar un fichero fuera de los comandos declarados en la tarea — ni `mv`/`rm` (denegados por el modo
de permisos del entorno) ni una copia manual vía Read/Write (trunca un fichero de este tamaño, según
ya ocurrió en el intento 1 de esta misma subtarea). Sin una vía segura de restaurarlo, no se quitó:
el fichero generado por la herramienta sigue intacto y encadenado. Quien tenga acceso de shell más
amplio puede repetir la comprobación si el dato empírico llega a importar en el futuro.

### D3 — Se convierte a `varchar` sin `CHECK`; la restricción de valores vive en el modelo

Sustituir el ENUM nativo por un `CHECK (status IN (...))` conservaría la validación en la base de
datos. Se descarta: reintroduce el problema original con otro nombre. Ampliar un `enumOptions`
volvería a exigir DDL, y el drift volvería a ser invisible para `db:check`, porque el modelo de
Drizzle tampoco declara `CHECK`s.

La restricción de valores vive donde el proyecto ya la declara: el `enumOptions` del
`*.aurora.yaml`, materializado en el `*.field-schema.ts` y aplicado por `@ApplySchema` en cada
handler. Es una decisión consciente: se cambia una garantía de base de datos por una de aplicación,
a cambio de que el modelo sea la única fuente de verdad. Los valores ya existentes en las filas no
se ven afectados, así que la conversión no puede introducir un valor inválido por sí misma.

### D4 — SQL de conversión: guarda por TIPO REAL de la columna, no por nombre del tipo

Por cada columna:

```sql
DO $$ BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_attribute a
    JOIN pg_class c ON c.oid = a.attrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_type t ON t.oid = a.atttypid
    WHERE n.nspname = 'public'
      AND c.relname = '<tabla>'
      AND a.attname = '<columna>'
      AND t.typtype = 'e'
  ) THEN
    ALTER TABLE public."<tabla>" ALTER COLUMN "<columna>" DROP DEFAULT;
    ALTER TABLE public."<tabla>" ALTER COLUMN "<columna>" TYPE varchar USING "<columna>"::text;
    -- Solo si el *.schema.ts declara un default para esta columna:
    ALTER TABLE public."<tabla>" ALTER COLUMN "<columna>" SET DEFAULT '<literal>';
  END IF;
END $$;
```

Y, tras convertir todas las columnas del BC, una sentencia por tipo:

```sql
DROP TYPE IF EXISTS public."<enum_type>";
```

Por qué cada pieza:

- **`t.typtype = 'e'` en vez de `t.typname = '<nombre>'`.** La guarda pregunta si la columna es de
  ALGÚN tipo ENUM, no si es de un tipo con ese nombre. Así la migración es correcta aunque el nombre
  heredado no siga la convención — el caso que D5 deja abierto — y sigue siendo un no-op limpio
  sobre una base de datos ya convertida (allí `typtype` vale `'b'`).
- **Cualificado por `nspname = 'public'`.** `pg_type.typname` y `pg_class.relname` no son únicos
  entre esquemas; sin el filtro, la guarda podría responder que sí por un objeto de otro esquema
  mientras el `ALTER TABLE` sin cualificar resuelve otro distinto vía `search_path`. Mismo
  razonamiento que ya documenta `20260830220002_add-impersonation-credential`.
- **`DROP DEFAULT` antes del `TYPE`.** Postgres intenta castear la expresión del default al tipo
  nuevo y puede fallar. Quitarlo y volver a ponerlo como literal `varchar` es determinista.
- **Solo se repone el default que el `*.schema.ts` declara.** Un default heredado que el modelo no
  declara es drift, y reponerlo lo perpetuaría. En este inventario solo
  `sap_integration_sap_event_log.status` tiene default (`'RECEIVED'`).
- **`varchar` sin longitud.** Es lo que declaran los diez `*.schema.ts`. Poner una longitud
  introduciría drift el día que alguien regenere.
- **`DROP TYPE` sin `CASCADE`.** Si algún objeto todavía depende del tipo, la sentencia falla y la
  migración entera revierte. Eso es lo deseado: un fallo ruidoso vale más que una dependencia
  borrada en silencio. `IF EXISTS` cubre la base de datos donde el tipo nunca existió.

Lo que NO hace falta y por qué: `NOT NULL` se preserva solo en un `ALTER COLUMN ... TYPE`; los
índices sobre la columna los reconstruye Postgres automáticamente. Ninguna de las dos cosas necesita
sentencia propia.

### D5 — El décimo tipo se descubre; la migración no depende de conocer su nombre

El BC `sap-integration` declara tres columnas `enum` (`sap_event_log.status`,
`sap_sync_error.source`, `sap_sync_error.stage`), pero la base de datos tiene cuatro tipos
`enum_sap_integration_*`. El cuarto solo puede resolverse consultando el catálogo. La subtarea de
`sap-integration` empieza por ahí:

```sql
-- 1. Tipos ENUM del esquema y la columna que los usa
SELECT c.relname AS tabla, a.attname AS columna, t.typname AS tipo
FROM pg_type t
JOIN pg_namespace n ON n.oid = t.typnamespace
LEFT JOIN pg_attribute a ON a.atttypid = t.oid AND a.attnum > 0 AND NOT a.attisdropped
LEFT JOIN pg_class c ON c.oid = a.attrelid
WHERE t.typtype = 'e' AND n.nspname = 'public'
ORDER BY t.typname;
```

Dos desenlaces, ambos ya cubiertos por D4:

- El cuarto tipo respalda una columna viva → se le añade su bloque `DO $$` de conversión.
- El cuarto tipo es huérfano (columna o tabla eliminada en una iteración anterior del BC) → basta su
  `DROP TYPE IF EXISTS`.

La consulta se ejecuta en modo lectura contra la base de datos de desarrollo, por la persona que
tenga acceso; ninguna subtarea escribe en una base de datos compartida.

### D6 — Orden de los cinco BCs: de menor a mayor riesgo operativo

`tools` → `northwind` → `sap-integration` → `iam` → `o-auth`.

El criterio es el tamaño de tabla y el impacto del lock: `ALTER COLUMN ... TYPE` reescribe la tabla
bajo `ACCESS EXCLUSIVE`. `tools_key_value` y `tools_procedure` son tablas de configuración, de
decenas de filas; `o_auth_credential` es un log de auditoría que crece con cada emisión de token y
es la única que puede tardar de verdad. Empezar por las pequeñas valida el patrón completo (guarda,
snapshot encadenado, `db:check` en verde) antes de aplicarlo donde el coste de un error es mayor.

Este orden es también el orden de la cadena de snapshots de D2 y, por tanto, el orden de las
dependencias entre subtareas.

### D7 — Estrategia de test y runner

No hay lógica escrita a mano que testear: el cambio son ficheros `.sql` y `.json`, más el README. La
verificación de cada subtarea es, en este orden:

1. `pnpm db:check` → exit 0. Prueba que el snapshot está bien encadenado y que no hay drift.
2. `pnpm --filter aurora-back test drizzle` → verde. Cubre
   `aurora-drizzle-schema.spec.ts`, `drizzle-migrations.module.spec.ts` y
   `dashboard-drizzle-layout.schema.spec.ts`: confirma que el grafo de esquema y el runner de
   migraciones siguen sanos.
3. Revisión manual del `migration.sql`: cada bloque cualificado por `public`, guarda por
   `typtype = 'e'`, `DROP TYPE` sin `CASCADE`.

No se añade ningún test nuevo. Un test que afirmara "ninguna migración referencia un tipo ENUM
nativo" fallaría hoy mismo contra `20260830220002_add-impersonation-credential`, que contiene un
`ALTER TYPE ... ADD VALUE` legítimo y ya aplicado; convertirlo en un test exigiría una lista de
excepciones que envejece peor que la revisión humana del diff. El requisito vive en el spec y se
revisa en el PR.

## Risks / Trade-offs

- **La cadena de snapshots se rompe si dos subtareas se ejecutan en paralelo** → las subtareas se
  declaran encadenadas (`depends-on`), y cada una verifica con `pnpm db:check` antes de cerrarse.
  Si la cadena se rompe, se detecta offline, no en la base de datos.
- **`o_auth_credential` puede bloquear varios minutos** al reescribirse bajo `ACCESS EXCLUSIVE` →
  es la última de la cadena, va en su propio PR, y la persona que la mergea decide la ventana. Si
  el tamaño lo desaconseja, esa migración se pospone sin bloquear las otras cuatro.
- **Se pierde la validación de valores en la base de datos** (D3) → aceptado a conciencia: la
  validación pasa a `@ApplySchema` sobre el `enumOptions` del YAML, que es la fuente de verdad del
  proyecto. Ninguna fila existente se invalida por la conversión.
- **El décimo tipo puede resultar ser algo distinto de lo previsto** (p. ej. un tipo de otro BC mal
  nombrado) → la guarda de D4 no depende del nombre, así que la migración sigue siendo correcta; lo
  único que cambiaría es en qué subtarea cae. La consulta de D5 se ejecuta antes de escribir el SQL.
- **`DROP TYPE` puede fallar por una dependencia no prevista** (una vista, una función) → la
  migración revierte entera y el fallo es visible. Es el comportamiento buscado, no un defecto.
- **Una base de datos virgen sigue sin poder construirse desde el historial** → limitación
  preexistente del baseline, ajena a este cambio; el README la documenta y este cambio no la agrava:
  todas sus sentencias son no-ops sobre esa base de datos.

## Migration Plan

1. Se mergea un PR por bounded context, en el orden de D6.
2. Al mergear, una persona aplica la migración sobre la base de datos compartida (`pnpm db:migrate`,
   o dejando que el arranque la aplique). El journal la registra por nombre de carpeta, así que una
   segunda aplicación es un no-op.
3. Rollback: no hay migración inversa. Volver a un ENUM nativo sería recrear la divergencia que este
   cambio elimina. Si una conversión hay que revertirla, se revierte el commit ANTES de aplicarla; ya
   aplicada, el estado correcto es hacia delante.
4. Cuando la última columna esté convertida, el README retira la sección de divergencia.

## Open Questions

- **¿Cuál es el cuarto tipo `enum_sap_integration_*`?** Pendiente para una persona (AU-6.3,
  2026-09-08): el worker headless de esta subtarea no tuvo ninguna herramienta permitida para
  ejecutar la consulta de catálogo de D5 contra la base de datos de desarrollo — no hay `psql` en el
  entorno, y `backend/scripts/db/` solo expone `generate.ts`, `migrate.ts` y `check.ts`, ninguno de
  los tres ejecuta SQL arbitrario de solo lectura. Por eso esta migración convierte solo las tres
  columnas ya verificadas del inventario (`sap_event_log.status`, `sap_sync_error.source`,
  `sap_sync_error.stage`); el cuarto tipo queda fuera de `migration.sql`. Quien tenga acceso de shell
  o de cliente Postgres a la base de datos de desarrollo puede ejecutar la consulta de D5, y si el
  cuarto tipo respalda una columna viva, esa conversión se añade en una migración de seguimiento con
  el mismo patrón de D4 — no cambia el enfoque ni el reparto en subtareas, porque la guarda de D4 no
  depende del nombre del tipo.

Cerrada (ya no es una pregunta abierta del diseño): si `drizzle-kit` tolera una carpeta de migración
sin `snapshot.json`. Ver la nota al final de D2 — el diseño no depende de la respuesta, así que deja
de bloquear nada; el dato empírico en sí sigue sin comprobarse.
