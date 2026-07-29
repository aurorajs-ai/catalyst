## ADDED Requirements

### Requirement: Exposición de translatedLocales del target en la subselección de relación GraphQL

La subselección de relación en el `<mod>.graphql.ts` frontend SHALL incluir `translatedLocales` DENTRO del bloque de la relación cuando el aggregate DESTINO tiene al menos un campo embedded-i18n (`isI18n: true` bajo estrategia distinta de `table`), de modo que cada fila relacionada traiga su propio `translatedLocales` — el tercer eslabón de la cadena de fallback que la columna de relación usa para resolver el display por locale (`activeLang` → idioma base → `translatedLocales[0]` del target → `''`). La decisión SHALL derivarse del `i18nStrategy` y de los campos `isI18n` del schema DESTINO (nunca del host), reusando el schema del target ya cargado en ese bloque de subselección (sin una segunda carga). Cuando el target NO tiene campos embedded-i18n, la subselección SHALL permanecer byte-idéntica: no se emite `translatedLocales`.

Esto complementa la emisión existente de `translatedLocales` a nivel de host (gateada por los campos i18n del propio módulo): antes, una fila traía su `translatedLocales` propio pero NO el de un aggregate alcanzado por relación, dejando el fallback de la columna de relación sin su último eslabón.

#### Scenario: Relación many-to-one a un target embedded-i18n expone translatedLocales

- **WHEN** se genera el `graphql.ts` de un módulo con una relación many-to-one a un aggregate cuyo `displayField` es un campo `isI18n: true` bajo estrategia embedded
- **THEN** el bloque de subselección de esa relación contiene `translatedLocales` junto al campo `<field>I18n` renombrado

#### Scenario: Relación many-to-many a un target embedded-i18n expone translatedLocales

- **WHEN** se genera el `graphql.ts` de un módulo con una relación many-to-many a un aggregate con un campo embedded-i18n
- **THEN** el bloque de subselección de esa relación contiene `translatedLocales`

#### Scenario: Relación a un target sin embedded-i18n no expone translatedLocales

- **WHEN** se genera el `graphql.ts` de un módulo con una relación a un aggregate table-strategy o sin campos `isI18n`
- **THEN** el bloque de subselección de esa relación NO contiene `translatedLocales` (byte-idéntico al comportamiento previo)
