# Briefing: propiedad `i18nStrategy` (`aurora-json-schema`)

> Este documento es un **contrato autosuficiente**. Quien lo abra para arrancar un change
> en `aurora-json-schema` NO tiene acceso a la conversación de origen (repo
> `aurora-catalyst`, change `centralize-langs`). Toda la información necesaria está aquí.

## 1. Objetivo

Añadir una propiedad NUEVA, `i18nStrategy`, al nivel de **módulo/aggregate** del schema
Aurora (`aurora-2.0.json`), para que un YAML `*.aurora.yaml` pueda declarar qué mecanismo de
traducción de datos usa: columnas jsonb embebidas en la misma tabla, o una tabla companion
separada. Esta propiedad es el input que consume `aurora-catalyst-cli` para decidir cómo
generar la infraestructura i18n de un aggregate (ver briefing hermano
`aurora-catalyst-cli.md`, mismo directorio de origen — ese change depende de esta
propiedad para poder implementarse).

## 2. Dónde encaja en el schema actual

`aurora-2.0.json` (fichero más reciente del catálogo de versiones; hay `aurora-1.0.json`
… `aurora-1.3.json` y `aurora-2020-12.json` también en el repo, pero `aurora-2.0.json` es
la versión activa) define el schema del fichero `*.aurora.yaml` completo como el objeto
JSON Schema raíz. Sus propiedades de **nivel módulo/aggregate** (no las de cada campo)
están en el `properties` de nivel raíz, líneas 603-704:

```json
"properties": {
  "version": { "type": "string", ... },
  "boundedContextName": { "type": "string", ... },
  "moduleName": { "type": "string", ... },
  "moduleNames": { "type": "string", ... },
  "aggregateName": { "type": "string", ... },
  "hasOAuth": { "type": "boolean", "default": false, ... },
  "hasTenant": { "type": "boolean", "default": false, ... },
  "hasAuditing": { "type": "boolean", "default": false, ... },
  "description": { "type": "string", ... },
  "front": { "$ref": "#/definitions/frontDefinition" },
  "aggregateProperties": {
    "type": "array",
    "items": { "$ref": "#/definitions/propertyDefinition" }
  },
  "additionalApis": { "type": "array", ... },
  "excludedFiles": { "type": "array", ... },
  "excludedOperations": { "$ref": "#/definitions/excludedOperationDefinition" }
}
```

`i18nStrategy` es un booleano-como-enum a este MISMO nivel — hermano de `hasOAuth` /
`hasTenant` / `hasAuditing`, no de las propiedades dentro de `aggregateProperties`. Añadir:

```json
"i18nStrategy": {
  "type": "string",
  "description": "Data-translation strategy for this aggregate's i18n fields (properties marked isI18n: true). 'embedded' stores translations as jsonb columns on the same table; 'table' derives a companion <aggregate>_i18n table. Only meaningful when at least one property declares isI18n: true.",
  "enum": ["embedded", "table"],
  "default": "embedded"
}
```

Insertarla junto a `hasAuditing` (después de la línea 668 `}` que cierra `hasAuditing`, antes
de `description` en línea 670) mantiene el agrupamiento existente de flags booleanos/enum de
configuración del módulo.

**No es requerida.** Un YAML sin ningún campo `isI18n: true` no necesita declararla — el
`default: "embedded"` cubre ese caso sin efecto (no hay campos i18n que generar de ninguna
forma). Solo importa cuando el aggregate tiene al menos un campo `isI18n: true`.

## 3. Semántica vigente de `isI18n` (ya existe, documentarla mejor)

`isI18n` YA EXISTE en `aurora-2.0.json`, dentro de `definitions.propertyDefinition` (línea
156-159):

```json
"isI18n": {
  "type": "boolean",
  "description": "Set property as i18n, this property will be used to translate the entity in the translation table"
}
```

Es un booleano por **campo** (dentro de `aggregateProperties`, no a nivel de módulo):
marca ese campo de negocio concreto como traducible. La descripción actual ("will be used
to translate the entity in the translation table") es una reliquia del generador legacy
que asumía SIEMPRE una tabla companion ("the translation table") — con `i18nStrategy` ya no
es cierto: en estrategia `embedded` no hay ninguna "translation table", el campo se traduce
con una columna jsonb en la misma tabla. Recomendado actualizar la descripción a algo como:

```json
"isI18n": {
  "type": "boolean",
  "description": "Marks this business field as translatable. The generator derives the technical i18n columns (embedded jsonb + search-text column, or a companion-table column) according to the aggregate-level 'i18nStrategy'. Do not declare the derived technical columns (id/rowId/foreign keys/timestamps of a companion table, or the <field>_i18n / <field>_i18n_search_text pair) by hand — the generator emits them."
}
```

Esto es una actualización de documentación, no un cambio de forma: `isI18n` sigue siendo
`{ "type": "boolean" }`, retrocompatible con cualquier YAML existente.

## 4. Relación entre `isI18n` y `i18nStrategy`

- `isI18n` (por campo) responde: **¿este campo de negocio se traduce?**
- `i18nStrategy` (por aggregate) responde: **¿CÓMO se almacenan las traducciones de TODOS
  los campos marcados `isI18n: true` de este aggregate?**

Son ortogonales pero `i18nStrategy` solo tiene efecto si existe al menos un campo con
`isI18n: true` en `aggregateProperties`. Un aggregate puede tener 0, 1 o N campos
`isI18n: true`; todos comparten la MISMA estrategia (no hay mezcla de `embedded` y `table`
dentro del mismo aggregate — la estrategia es una decisión de todo el aggregate, no
campo a campo).

Ejemplo (contrato completo en el briefing de `aurora-catalyst-cli.md`, sección "Contrato
YAML"):

```yaml
i18nStrategy: table   # decisión a nivel de módulo/aggregate

aggregateProperties:
  - name: name
    isI18n: true        # decisión a nivel de campo — SÍ se traduce
    type: varchar
    maxLength: 128
  - name: iso3166Alpha2
    type: char           # sin isI18n — NO se traduce, vive solo en la tabla padre
    length: 2
```

## 5. Fuera de alcance de este change

- Generar código a partir de `i18nStrategy` — eso vive en `aurora-catalyst-cli` (briefing
  hermano).
- Validar en el schema que `i18nStrategy: table` sin ningún campo `isI18n: true` sea un
  error (o viceversa) — es una decisión de validación semántica que puede añadirse aquí SI
  el mantenedor de `aurora-json-schema` lo considera oportuno (JSON Schema puro no expresa
  fácilmente "si X entonces al menos un elemento de Y cumple Z"; requeriría `if`/`then` con
  `contains` sobre `aggregateProperties`), pero no es un requisito duro de este contrato.
