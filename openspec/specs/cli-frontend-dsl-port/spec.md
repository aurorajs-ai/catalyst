# cli-frontend-dsl-port Specification

## Purpose

`aurora-catalyst-cli` scaffolds and generates the same frontend code the consumer repo hand-ports elsewhere in this program: codegen `.eta` templates that regenerate on every `catalyst generate`, and init-only scaffold copies that are laid down once and then edited directly. Following the pattern already established in F2 (backend codegen) and F3 (backend cutover) — port the consumer first, then mirror the port into the CLI while the shape is fresh — this capability mirrors the frontend's Sequelize-to-Aurora-Query-DSL port into the CLI's templates. Without this mirror, every `catalyst generate` or `catalyst new` would keep emitting frontend code in the old Sequelize-shaped format, which is now broken against the F3 backend: newly generated modules would fail the same way the hand-ported consumer code did before its port landed. The templates covered are the graphql/resolvers/list/detail/columns `.eta` templates for codegen, and the data-table builder library plus package-level `graphql.ts` files for the init-only scaffold.

## Requirements

### Requirement: Port de las plantillas de codegen `.eta` del frontend al Aurora Query DSL

Las plantillas de codegen `.eta` del frontend de la CLI SHALL emitir código en el formato del Aurora Query DSL, como espejo mecánico del port del consumidor. `__module_name__.graphql.ts.eta` MUST declarar los args SDL como `QueryStatementInput`; `__module_name__.resolvers.ts.eta` y `__module_name__-list.component.ts.eta` MUST emitir las llamadas a `buildSortOrder`/`buildSearchWhere`/`buildFilterWhere` con la firma portada; `__module_name__.columns.ts.eta` MUST actualizar los comentarios que citan `toSequelizeWhereKey`/`$a.b$`; y `__module_name__-detail.component.ts.eta` MUST emitir la clave de operador desnuda (`in` en vez de `[Operator.in]`).

#### Scenario: La plantilla graphql emite el input del DSL

- **WHEN** `catalyst generate` produce el `*.graphql.ts` de un módulo
- **THEN** los args SDL emitidos son `QueryStatementInput`, no `QueryStatement`

#### Scenario: La plantilla de detalle emite operadores desnudos

- **WHEN** la plantilla de detalle emite un filtro `in` para membership
- **THEN** produce `{ id: { in: [...] } }`, no `{ id: { [Operator.in]: [...] } }`

#### Scenario: El código emitido casa con el backend de F3

- **WHEN** un módulo recién generado ejecuta una query de listado
- **THEN** produce un statement del Aurora Query DSL aceptado por el backend Drizzle de F3

### Requirement: Port de los scaffolds init-only del frontend de la CLI

Los scaffolds init-only del frontend de la CLI SHALL portarse al Aurora Query DSL. Las copias de la librería builder bajo `frontend/application/src/@aurora/components/data-table/lib/*` MUST reflejar los builders portados del consumidor (mismas formas DSL), y los `frontend/packages/**/data-access/*.graphql.ts` MUST declarar sus args SDL como `QueryStatementInput`. Al ser código plano (no `.eta`), MUST editarse directamente.

#### Scenario: Los builders scaffold reflejan la forma DSL del consumidor

- **WHEN** `catalyst new` scaffolda la librería `data-table/lib`
- **THEN** los builders emitidos producen order `[{field,dir}]`, claves desnudas y nodo `relations`, idénticos a los del consumidor portado

#### Scenario: Los graphql.ts de los paquetes usan el input nuevo

- **WHEN** un paquete scaffold declara operaciones de query
- **THEN** sus args SDL son `QueryStatementInput`, sin `QueryStatement` legado

#### Scenario: Un frontend scaffoldeado no emite formato Sequelize roto

- **WHEN** se scaffolda un frontend nuevo y se compila contra el backend de F3
- **THEN** no queda formato de query Sequelize-shaped que rompa contra el DSL
