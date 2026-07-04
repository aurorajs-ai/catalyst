## ADDED Requirements

### Requirement: Port de los paquetes scaffold init-only de la CLI a Drizzle

La CLI SHALL portar sus paquetes scaffold init-only bajo `aurora-catalyst-cli/src/templates/backend/packages/{iam,o-auth,hub,authorization-code,queue-manager}` de las semánticas Sequelize a las de Drizzle, como espejo mecánico del port del consumidor. Estos ficheros son `.ts`/`.graphql` planos (scaffold, no `.eta` de codegen): se editan directamente y MUST NO seguir scaffoldeando persistencia Sequelize.

#### Scenario: Un scaffold portado no referencia Sequelize

- **WHEN** se inspecciona un paquete scaffold portado
- **THEN** no quedan `@Table`/`@Column`/`DataTypes.*`/`SequelizeCatalystRepository`/`SequelizeModule.forFeature`, y la persistencia usa las formas Drizzle equivalentes

#### Scenario: Un proyecto nuevo scaffoldeado compila contra el motor de F1

- **WHEN** `catalyst new` genera un proyecto con los paquetes portados
- **THEN** el backend scaffoldeado compila contra el `@aurorajs.dev/core-back` de F1, sin arrastrar persistencia Sequelize rota

### Requirement: El scaffold portado refleja el port del consumidor

El port del scaffold SHALL aplicar las mismas familias de transformación que el port del consumidor (include→DSL, `Transaction`→`tx`, SQL crudo→`pg`, limpieza `dataValues`), para evitar drift entre lo que la CLI scaffolda y lo que el consumidor ya corre.

#### Scenario: El scaffold usa el Aurora Query DSL como el consumidor

- **WHEN** un scaffold construía consultas con `include` de Sequelize
- **THEN** el port usa el Aurora Query DSL (`relations`/`where`), igual que el código equivalente ya portado en el consumidor
