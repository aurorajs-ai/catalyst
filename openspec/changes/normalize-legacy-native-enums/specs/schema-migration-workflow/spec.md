## ADDED Requirements

### Requirement: El tipo real de una columna coincide con el que declara su `*.schema.ts`

Toda columna que un `*.schema.ts` declare como `varchar` MUST ser de un tipo carácter en la base de
datos, nunca un tipo ENUM nativo de Postgres. El sistema SHALL convertir a `varchar` las columnas
heredadas que hoy incumplen esa correspondencia y SHALL eliminar el tipo ENUM que queda sin uso.

La divergencia importa porque `pnpm db:check` compara los `*.schema.ts` contra el snapshot, no
contra la base de datos: una columna que sea ENUM nativo pasa el chequeo de drift y aun así rechaza
en runtime cualquier valor que el ENUM no conozca. La conversión traslada la restricción de valores
al único sitio que el modelo declara: el `enumOptions` del YAML y la validación de aplicación.

#### Scenario: Un valor nuevo del `enumOptions` se persiste sin DDL adicional

- **WHEN** un change añade una opción al `enumOptions` de un campo cuya columna era ENUM nativo, y
  regenera el módulo
- **THEN** persistir una fila con ese valor nuevo funciona sin ningún `ALTER TYPE`
- **AND** la migración del change no contiene ninguna sentencia sobre un tipo ENUM nativo

#### Scenario: La conversión preserva los valores existentes

- **WHEN** se aplica la migración de conversión sobre una base de datos con filas en la columna
- **THEN** cada fila conserva exactamente el mismo texto que tenía antes de la conversión
- **AND** la columna mantiene su carácter obligatorio u opcional y su valor por defecto declarado

#### Scenario: El tipo ENUM huérfano desaparece

- **WHEN** se ha convertido la última columna que usaba un tipo ENUM nativo
- **THEN** ese tipo ya no existe en el esquema
- **AND** el borrado no arrastra ninguna dependencia: si algún objeto todavía usara el tipo, la
  migración falla en vez de eliminarlo en cascada

### Requirement: La conversión de tipos heredados es idempotente y segura en cualquier base de datos

Cada migración de conversión MUST ser un no-op sobre una base de datos donde la columna ya sea
`varchar`, y MUST NOT fallar sobre una base de datos construida solo a partir del historial de
migraciones, donde el tipo ENUM nativo nunca existió. La decisión SHALL tomarse consultando el
catálogo de Postgres por el tipo REAL de la columna, no por el nombre del tipo.

Consultar por el tipo real, y no por el nombre, es lo que hace la migración correcta frente a un
tipo ENUM cuyo nombre no siga la convención heredada.

#### Scenario: Base de datos ya convertida

- **WHEN** la migración se aplica por segunda vez, o sobre una base de datos cuya columna ya es
  `varchar`
- **THEN** no modifica nada y termina sin error

#### Scenario: Base de datos sin el tipo heredado

- **WHEN** la migración se aplica sobre una base de datos construida solo desde el historial de
  migraciones, donde la columna siempre fue `varchar` y el tipo ENUM nunca se creó
- **THEN** no modifica nada y termina sin error, sin bloquear el arranque

### Requirement: Ninguna migración nueva depende de un tipo ENUM nativo

A partir de este cambio, ninguna `migration.sql` nueva MUST contener `CREATE TYPE ... AS ENUM`,
`ALTER TYPE ... ADD VALUE` ni ninguna otra sentencia que dependa de un tipo ENUM nativo, salvo el
`DROP TYPE` que retira uno heredado. El conjunto de valores admitidos de un campo SHALL vivir en el
`enumOptions` de su `*.aurora.yaml` y en la validación de aplicación que de él se genera.

#### Scenario: Revisión de una migración nueva

- **WHEN** se revisa el `migration.sql` de un change posterior a este
- **THEN** no aparece ninguna sentencia que cree un tipo ENUM ni que le añada un valor

#### Scenario: El drift check sigue en verde

- **WHEN** se ejecuta `pnpm db:check` tras añadir las migraciones de conversión
- **THEN** termina con exit 0, porque ningún `*.schema.ts` cambia: el modelo ya declaraba `varchar`
