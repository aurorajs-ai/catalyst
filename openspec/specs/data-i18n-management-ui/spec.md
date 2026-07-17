# data-i18n-management-ui Specification

## Purpose
Contrato UX para los módulos i18n generados (patrón del legacy Aurora). La implementación la emite el CLI y queda gateada como `country`; este change fija el contrato y lo entrega en el briefing de `aurora-catalyst-cli`.
## Requirements
### Requirement: Columna de traducciones en los listados i18n

Los listados de módulos con campos i18n SHALL mostrar una columna "Traducciones" con un icono desplegable que lista los idiomas de `environment.lang.langs`, cada uno con su bandera (metadatos del catálogo matcheados por `iso6392`, estén o no activos en BD) y la acción **Editar** si la traducción existe o **Nuevo** si falta. El icono SHALL destacarse visualmente cuando falte la traducción de algún idioma de `environment.lang.langs` (fuente: `availableLangs` en estrategia tabla, `translatedLocales` en embedded).

#### Scenario: Fila completamente traducida

- **WHEN** `environment.lang.langs = ['es', 'en']` y la fila tiene traducción en ambos
- **THEN** el icono se muestra en estado normal y el desplegable ofrece Editar con bandera para `en` y `es`

#### Scenario: Fila con traducción ausente

- **WHEN** `environment.lang.langs = ['es', 'en']` y la fila solo tiene traducción en `es`
- **THEN** el icono se muestra destacado y el desplegable ofrece **Nuevo** para `en` y **Editar** para `es`

#### Scenario: Idioma del environment listado aunque esté inactivo en el catálogo

- **WHEN** `pt` está en `environment.lang.langs` y el catálogo lo tiene con `isActive: false`
- **THEN** el desplegable de traducciones incluye `pt` con su bandera (la gestión de traducciones la gobierna el environment, no el flag del catálogo)

### Requirement: Edición de una traducción no principal

Al editar una traducción de un idioma distinto del principal, el formulario SHALL bloquear todos los campos no traducibles (solo lectura, con los valores del idioma principal como referencia) y permitir editar únicamente los campos `isI18n`, mostrando el idioma en edición con su bandera y ofreciendo la acción **Borrar traducción**.

#### Scenario: Campos no traducibles bloqueados

- **WHEN** se edita la traducción `en` de un país cuyos campos i18n son `name`, `slug` y las áreas administrativas
- **THEN** `iso3166Alpha2`, `iso3166Numérico`, `prefijo` y demás campos no traducibles se muestran deshabilitados y solo los campos i18n admiten cambios

#### Scenario: Borrar una traducción no principal

- **WHEN** el usuario pulsa "Borrar traducción" en la traducción `en`
- **THEN** se elimina solo esa traducción (fila companion en estrategia tabla; claves del locale en los mapas embedded, con recálculo de `search_text`/`translatedLocales`) y la fila principal permanece

### Requirement: El idioma principal viene de environment.lang.base

El idioma principal de datos SHALL ser `environment.lang.base`. Editar el ítem en su idioma principal SHALL presentar el formulario completo (campos base + traducibles) y SHALL NOT ofrecer la acción "Borrar traducción": la traducción del idioma base es obligatoria e imborrable (invariante a enforcar server-side; fuente de enforcement en open questions del design).

#### Scenario: Edición en idioma principal

- **WHEN** `environment.lang.base = 'es'` y el usuario edita la traducción `es` de un ítem
- **THEN** todos los campos son editables y no aparece la opción de borrar traducción

### Requirement: Borrado del ítem en cascada aplicativa

Borrar un ítem desde el listado SHALL eliminar la fila principal y TODAS sus traducciones. En estrategia tabla la cascada es APLICATIVA: el delete handler generado SHALL borrar las filas de la companion por `<agregado>Id` antes de borrar la principal, sin constraint de BD (patrón del legacy, que declaraba `avoidConstraint: true`).

#### Scenario: Borrado propaga a las traducciones

- **WHEN** el usuario borra desde el listado un país con traducciones en `es` y `en`
- **THEN** el handler elimina las filas de la companion con ese `countryId` y después la fila principal, sin huérfanos
