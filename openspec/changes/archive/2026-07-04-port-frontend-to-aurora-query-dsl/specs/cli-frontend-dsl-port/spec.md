## ADDED Requirements

### Requirement: Port de las plantillas de codegen `.eta` del frontend al Aurora Query DSL

Las plantillas de codegen `.eta` del frontend de la CLI SHALL emitir código en el formato del Aurora Query DSL, como espejo mecánico del port del consumidor. `__module_name__.graphql.ts.eta` MUST declarar los args SDL como `AuroraQueryStatementInput`; `__module_name__.resolvers.ts.eta` y `__module_name__-list.component.ts.eta` MUST emitir las llamadas a `buildSortOrder`/`buildSearchWhere`/`buildFilterWhere` con la firma portada; `__module_name__.columns.ts.eta` MUST actualizar los comentarios que citan `toSequelizeWhereKey`/`$a.b$`; y `__module_name__-detail.component.ts.eta` MUST emitir la clave de operador desnuda (`in` en vez de `[Operator.in]`).

#### Scenario: La plantilla graphql emite el input del DSL

- **WHEN** `catalyst generate` produce el `*.graphql.ts` de un módulo
- **THEN** los args SDL emitidos son `AuroraQueryStatementInput`, no `QueryStatement`

#### Scenario: La plantilla de detalle emite operadores desnudos

- **WHEN** la plantilla de detalle emite un filtro `in` para membership
- **THEN** produce `{ id: { in: [...] } }`, no `{ id: { [Operator.in]: [...] } }`

#### Scenario: El código emitido casa con el backend de F3

- **WHEN** un módulo recién generado ejecuta una query de listado
- **THEN** produce un statement del Aurora Query DSL aceptado por el backend Drizzle de F3

### Requirement: Port de los scaffolds init-only del frontend de la CLI

Los scaffolds init-only del frontend de la CLI SHALL portarse al Aurora Query DSL. Las copias de la librería builder bajo `frontend/application/src/@aurora/components/data-table/lib/*` MUST reflejar los builders portados del consumidor (mismas formas DSL), y los `frontend/packages/**/data-access/*.graphql.ts` MUST declarar sus args SDL como `AuroraQueryStatementInput`. Al ser código plano (no `.eta`), MUST editarse directamente.

#### Scenario: Los builders scaffold reflejan la forma DSL del consumidor

- **WHEN** `catalyst new` scaffolda la librería `data-table/lib`
- **THEN** los builders emitidos producen order `[{field,dir}]`, claves desnudas y nodo `relations`, idénticos a los del consumidor portado

#### Scenario: Los graphql.ts de los paquetes usan el input nuevo

- **WHEN** un paquete scaffold declara operaciones de query
- **THEN** sus args SDL son `AuroraQueryStatementInput`, sin `QueryStatement` legado

#### Scenario: Un frontend scaffoldeado no emite formato Sequelize roto

- **WHEN** se scaffolda un frontend nuevo y se compila contra el backend de F3
- **THEN** no queda formato de query Sequelize-shaped que rompa contra el DSL
