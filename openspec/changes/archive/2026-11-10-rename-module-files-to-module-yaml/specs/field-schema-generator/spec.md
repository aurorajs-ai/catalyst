## MODIFIED Requirements

### Requirement: Header and source trace preserved in generated output

El generador SHALL mantener el header `@aurora-catalyst-generated` + `@source blueprint/<path>.module.yaml` al inicio del fichero generado. Las entries `relation` añadidas NO SHALL alterar la presencia ni el formato de este header.

#### Scenario: Header remains at top of file

- **WHEN** se regenera un `*.field-schema.ts` que ahora incluye entries `relation`
- **THEN** las primeras líneas del fichero siguen siendo el comment block con `@aurora-catalyst-generated` y `@source ...`

#### Scenario: The source trace names the module definition file

- **WHEN** se genera el `*.field-schema.ts` del módulo `iam/account`
- **THEN** el header contiene `@source blueprint/iam/account.module.yaml`
- **AND** el comentario de documentación del field schema dice `derived from blueprint/iam/account.module.yaml.`
- **AND** ninguna línea del fichero contiene `.aurora.yaml`
