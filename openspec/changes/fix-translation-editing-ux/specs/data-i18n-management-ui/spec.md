## ADDED Requirements

### Requirement: La guía del idioma base se muestra pero no se persiste sin edición

El formulario de una traducción ausente SHALL seguir pre-rellenando cada control `isI18n` con el valor del idioma base como guía editable, y SHALL NOT persistir esa guía si el usuario no la ha editado. La clave del locale en edición se escribe en el mapa por-locale SOLO cuando (a) el control ha cambiado de valor —estado *dirty* del CONTROL, nunca el del formulario, que se ensucia con cualquier otro campo— o (b) esa clave ya existía en el mapa original del registro. Persistir una guía intacta crea una traducción falsa (el texto del idioma base guardado como si fuera la traducción del locale destino) y, peor, apaga el indicador de traducción ausente: el registro pasa a declararse traducido sin estarlo.

La UI SHALL señalar que el contenido mostrado es la guía del idioma base y no una traducción existente, de modo que el usuario distinga "esto ya está traducido así" de "esto es el texto original, tradúcelo". El gate `[disabled]` del botón Guardar no cuenta como protección: es de formulario, no de control, y el envío implícito con Enter lo elude por completo.

Esta regla gobierna la estrategia `embedded`, donde el mapa por-locale se fusiona en el cliente. La estrategia `table` SHALL exhibir el mismo comportamiento observable — guardar sin editar no crea la fila companion del locale ausente.

#### Scenario: Guardar sin tocar el control no crea la traducción

- **GIVEN** un registro con traducción en el idioma base y sin traducción en `en`
- **WHEN** el usuario abre la edición de la traducción `en`, modifica OTRO campo del formulario y guarda
- **THEN** el mapa por-locale del campo `isI18n` sigue sin la clave `en`
- **AND** `translatedLocales` no incluye `en`
- **AND** el icono del listado sigue destacando que falta la traducción

#### Scenario: Editar la guía sí persiste la traducción

- **GIVEN** un registro sin traducción en `en` y el control pre-relleno con el texto del idioma base
- **WHEN** el usuario edita el control y guarda
- **THEN** el mapa por-locale persiste la clave `en` con el texto editado
- **AND** el icono del listado deja de destacar ese idioma

#### Scenario: Una traducción existente se sigue guardando aunque no se edite

- **GIVEN** un registro que YA tiene traducción en `en`
- **WHEN** el usuario abre esa traducción, no toca el control y guarda tras cambiar otro campo
- **THEN** la clave `en` se conserva con su valor previo, sin borrarse ni reescribirse con la guía

#### Scenario: El envío implícito con Enter no elude la regla

- **GIVEN** un registro sin traducción en `en` y el control pre-relleno con la guía
- **WHEN** el usuario pulsa Enter dentro del formulario sin haber editado el control
- **THEN** el envío no persiste la clave `en`

## MODIFIED Requirements

### Requirement: Columna de traducciones en los listados i18n

Los listados de módulos con campos i18n SHALL mostrar una columna "Traducciones" con un icono desplegable que lista los idiomas de `environment.lang.langs`, cada uno con su bandera (metadatos del catálogo matcheados por `iso6392`, estén o no activos en BD) y la acción **Editar** si la traducción existe o **Nuevo** si falta. El icono SHALL destacarse visualmente cuando falte la traducción de algún idioma de `environment.lang.langs` (fuente: `availableLangs` en estrategia tabla, `translatedLocales` en embedded).

La fuente de activación del destacado SHALL ser exactamente la misma que la del desplegable — el conjunto ya resuelto por `LangService.panel()` (intersección de `environment.lang.langs` con el catálogo) — y SHALL NOT volver a filtrarse por el flag `isActive` del catálogo (`BR-COMMON-LANG-002`, caso 2 de su tabla exhaustiva). Filtrar por `isActive` dentro de la celda deja idiomas del environment sin contar y el icono no destaca pese a faltar la traducción, contradiciendo al desplegable que el mismo componente pinta al lado.

#### Scenario: Fila completamente traducida

- **WHEN** `environment.lang.langs = ['es', 'en']` y la fila tiene traducción en ambos
- **THEN** el icono se muestra en estado normal y el desplegable ofrece Editar con bandera para `en` y `es`

#### Scenario: Fila con traducción ausente

- **WHEN** `environment.lang.langs = ['es', 'en']` y la fila solo tiene traducción en `es`
- **THEN** el icono se muestra destacado y el desplegable ofrece **Nuevo** para `en` y **Editar** para `es`

#### Scenario: Idioma del environment listado aunque esté inactivo en el catálogo

- **WHEN** `pt` está en `environment.lang.langs` y el catálogo lo tiene con `isActive: false`
- **THEN** el desplegable de traducciones incluye `pt` con su bandera (la gestión de traducciones la gobierna el environment, no el flag del catálogo)

#### Scenario: El destacado del icono ignora el flag isActive del catálogo

- **WHEN** `pt` está en `environment.lang.langs`, el catálogo lo tiene con `isActive: false` y la fila no tiene traducción en `pt`
- **THEN** el icono se muestra destacado
- **AND** el desplegable ofrece **Nuevo** para `pt`

### Requirement: Edición de una traducción no principal

Al editar una traducción de un idioma distinto del principal, el formulario SHALL bloquear todos los campos no traducibles (solo lectura, con los valores del idioma principal como referencia) y permitir editar únicamente los campos `isI18n`, mostrando el idioma en edición con su bandera y ofreciendo la acción **Borrar traducción**.

El idioma en edición SHALL ser visible en la propia pantalla —bandera más nombre del idioma, en la cabecera de la página o del diálogo— siempre que la ruta lleve un `:langId`, tanto al crear (`new/:id/:langId`) como al editar (`edit/:id/:langId`). Resolverlo SHALL reutilizar `LangService.panel()` y el mismo helper de bandera que usa la celda del listado, sin introducir un segundo catálogo; cuando el `iso6392` no esté en el panel, se muestra el código como último recurso. Una cabecera que solo diga "Editar &lt;Módulo&gt;" es insuficiente: dos traducciones del mismo registro serían indistinguibles.

#### Scenario: Campos no traducibles bloqueados

- **WHEN** se edita la traducción `en` de un país cuyos campos i18n son `name`, `slug` y las áreas administrativas
- **THEN** `iso3166Alpha2`, `iso3166Numérico`, `prefijo` y demás campos no traducibles se muestran deshabilitados y solo los campos i18n admiten cambios

#### Scenario: Borrar una traducción no principal

- **WHEN** el usuario pulsa "Borrar traducción" en la traducción `en`
- **THEN** se elimina solo esa traducción (fila companion en estrategia tabla; claves del locale en los mapas embedded, con recálculo de `search_text`/`translatedLocales`) y la fila principal permanece

#### Scenario: La cabecera identifica el idioma en edición

- **WHEN** el usuario abre `edit/:id/en` de un registro traducible y `en` está en `environment.lang.langs`
- **THEN** la cabecera muestra la bandera de `en` y el nombre del idioma junto al título

#### Scenario: Crear una traducción también identifica el idioma

- **WHEN** el usuario abre `new/:id/pt` desde la acción **Nuevo** del desplegable de traducciones
- **THEN** la cabecera muestra la bandera y el nombre de `pt`

### Requirement: El idioma principal viene de environment.lang.base

El idioma principal de datos SHALL ser `environment.lang.base`. Editar el ítem en su idioma principal SHALL presentar el formulario completo (campos base + traducibles) y SHALL NOT ofrecer la acción "Borrar traducción": la traducción del idioma base es obligatoria e imborrable (invariante a enforcar server-side; fuente de enforcement en open questions del design).

Esa invariante SHALL cerrarse también en el formulario: vaciar un control `isI18n` mientras se edita en el idioma base SHALL NOT eliminar la entrada base del campo cuando el campo conserva traducciones en otros locales; el envío se rechaza con un mensaje que nombra el idioma base como obligatorio. Vaciar el control SHALL seguir eliminando la clave para cualquier locale NO base (vacío significa ausente), y para el idioma base SHALL permitirse únicamente cuando la eliminación deja el campo sin ninguna traducción — un campo `isI18n` opcional puede quedarse sin ningún valor, pero nunca traducido a otros idiomas y no al principal. Sin esta regla, un campo `isI18n` declarado `nullable: true` no recibe validador `required` y el borrado del idioma principal queda accesible por una puerta trasera que la ausencia del botón "Borrar traducción" pretendía cerrar.

#### Scenario: Edición en idioma principal

- **WHEN** `environment.lang.base = 'es'` y el usuario edita la traducción `es` de un ítem
- **THEN** todos los campos son editables y no aparece la opción de borrar traducción

#### Scenario: Vaciar el campo en idioma base con otras traducciones vivas se rechaza

- **GIVEN** `environment.lang.base = 'es'` y un registro con traducciones en `es` y `en` de un campo `isI18n` opcional
- **WHEN** el usuario vacía el control editando en `es` e intenta guardar
- **THEN** el envío se rechaza con un mensaje que nombra el idioma base como obligatorio
- **AND** la traducción `es` se conserva intacta

#### Scenario: Vaciar el campo en idioma base sin otras traducciones sí lo deja vacío

- **GIVEN** `environment.lang.base = 'es'` y un registro cuyo campo `isI18n` opcional solo tiene traducción en `es`
- **WHEN** el usuario vacía el control editando en `es` y guarda
- **THEN** el campo queda sin ninguna traducción y `translatedLocales` deja de incluir `es`

#### Scenario: Vaciar el campo en un idioma no principal sigue borrando esa traducción

- **GIVEN** `environment.lang.base = 'es'` y un registro con traducciones en `es` y `en`
- **WHEN** el usuario vacía el control editando en `en` y guarda
- **THEN** la clave `en` desaparece del mapa y `translatedLocales` deja de incluirla, conservando `es`
