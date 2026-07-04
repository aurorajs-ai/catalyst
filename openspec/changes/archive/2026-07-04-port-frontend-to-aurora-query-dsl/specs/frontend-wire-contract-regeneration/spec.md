## ADDED Requirements

### Requirement: Actualización de los args SDL de los documentos de operación a `AuroraQueryStatementInput`

Los 34 documentos de operación `*.graphql.ts` generados SHALL declarar sus args de query como `AuroraQueryStatementInput` en su SDL `gql` en lugar de `QueryStatement`. El cambio MUST aplicarse editando directamente los ficheros `@aurora-catalyst-generated` (editables, HR-CODEGEN-001), acotado a los args `$query:`/`$constraint:` dentro de los bloques `gql`, sin crear módulos paralelos.

#### Scenario: Un documento de operación referencia el input nuevo

- **WHEN** una operación declara `$query: QueryStatement` / `$constraint: QueryStatement`
- **THEN** el port la reescribe a `$query: AuroraQueryStatementInput` / `$constraint: AuroraQueryStatementInput`, casando con el schema del backend de F3

#### Scenario: No queda ningún arg SDL con el nombre legado

- **WHEN** se completa el barrido de los 34 documentos
- **THEN** `rg` reporta cero apariciones de `QueryStatement` como tipo de arg SDL en los `*.graphql.ts` del frontend

### Requirement: Regeneración de `aurora.types.ts` vía graphql-codegen contra el schema de F3

`aurora.types.ts` SHALL regenerarse con `pnpm --filter aurora-front graphql:types` (graphql-codegen contra `../backend/src/**/*.graphql`) de modo que los tipos de query pasen de `InputMaybe<QueryStatement>` a `InputMaybe<AuroraQueryStatement>`. La regeneración MUST completar sin errores de validación de operación (toda operación casa con el schema de F3).

#### Scenario: Los tipos de wire reflejan el input del DSL

- **WHEN** se regenera `aurora.types.ts` tras actualizar los args SDL
- **THEN** los campos de query/constraint se tipan contra `AuroraQueryStatement` generado del schema de F3

#### Scenario: graphql-codegen falla ruidosamente si queda un arg legado

- **WHEN** un `*.graphql.ts` conserva `$query: QueryStatement` con el schema de F3
- **THEN** `graphql:types` (que corre en `prebuild`/`prestart`) falla de forma visible, no silenciosa, señalando la operación pendiente
