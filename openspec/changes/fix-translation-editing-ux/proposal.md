## Why

El juicio dual de `align-custom-field-option-i18n` (follow-up 10.4) dejó cuatro defectos del
**gestor de traducciones** que el generador emite. No son de un módulo: los emiten las mismas
plantillas para **todos** los agregados con campos `isI18n`, y hoy se ven idénticos en los cuatro
módulos que ya los consumen (`common/country`, `tools/custom-field-group`,
`tools/custom-field-definition`, `tools/custom-field-option`).

**Agrupación (justificación en una línea):** los cuatro comparten agregado (`data-i18n-management-ui`),
plantillas (`*-form`, `*-detail`, `*-list-translations-cell`) y modo de fallo — *la pantalla miente
sobre el estado de traducción de un registro* — así que van juntos; los follow-ups del memo de
`static-graphql-documents` van aparte (`harden-generator-emission-contract`) porque tocan el motor de
emisión, no la UX de datos traducidos.

Verificado hoy contra las plantillas y el código generado:

1. **Se persiste una traducción falsa** (`__module_name__-form.component.ts.eta` L426 y L479). El
   control i18n se inicializa con `map[editLang()] ?? map[base] ?? <default>`: cuando la traducción
   del idioma destino **no existe**, el campo aparece pre-relleno con el texto del idioma base —
   una guía editable, decisión deliberada del diseño embedded. Pero `submit()` no distingue guía de
   contenido: `if (label.trim()) map[editLang()] = label` escribe la guía **verbatim**, así que el
   registro acaba con una traducción `en` que en realidad es el texto en `es`, y el icono de "falta
   traducción" se apaga — el usuario cree que ya está traducido.

   Matiz de reproducción (importante para el test): el botón Guardar está gateado por
   `!form.signalForm().dirty()`, que es **estado de formulario, no de control**. Los vectores reales
   son (a) otro control del mismo formulario ensucia el form y arrastra la guía intacta al payload —
   trivial en un agregado con dos campos traducibles — y (b) el submit implícito con Enter, que
   invoca `submit()` directamente sin pasar por el `[disabled]` del botón.

2. **Se puede borrar la traducción del idioma base vaciando el campo** (misma plantilla, L481/L487).
   La rama `else { delete map[editLang()] }` se aplica a cualquier locale, base incluido. En un campo
   i18n `nullable: true` —el caso de `tools/custom-field-option.label`, verificado— no hay validador
   `required` que lo impida, así que vaciar el control y guardar deja el registro **sin idioma base**
   mientras conserva el resto de traducciones. `data-i18n-management-ui` declara esa traducción
   "obligatoria e imborrable" y por eso NO ofrece "Borrar traducción" para el idioma principal: la
   invariante existe, pero tiene una puerta trasera.

3. **La pantalla no dice qué idioma se está editando** (`partials/form/view-frame.eta` L69-80). La
   cabecera renderiza `{{ mode() === 'new' ? t('Create') : t('Edit') }} {{ t('<bc>.<mod>.<Module>') }}`
   y nada más. El único sitio donde se resuelve el nombre del idioma es
   `deleteTranslationLangName`, y solo alimenta el diálogo de confirmación de borrado. El contrato
   pide "mostrando el idioma en edición con su bandera"; en pantalla no hay ni bandera ni nombre, así
   que dos pestañas abiertas sobre traducciones distintas del mismo registro son indistinguibles.

4. **El icono de "falta traducción" gatea por `isActive`**
   (`__module_name__-list-translations-cell.component.ts.eta` L84):
   `panel().some((lang) => lang.isActive && !isTranslated(...))`. `LangService.panel()` **ya** es la
   intersección de `environment.lang.langs` con el catálogo, y deliberadamente no filtra por
   `isActive`; volver a filtrar aquí contradice `BR-COMMON-LANG-002` (caso 2 de su tabla: un idioma
   del environment con `isActive: false` cuenta igual) y hace que un idioma sin traducir **no
   destaque** el icono. Nótese que el desplegable de justo al lado, `isTranslated`, sí es correcto:
   la incoherencia está dentro del mismo componente.

## What Changes

- **Guía sí, persistencia no.** El control i18n sigue pre-rellenándose con el texto del idioma base
  cuando falta la traducción (la guía es útil y es diseño deliberado), pero `submit()` SHALL escribir
  la clave del locale **solo** si el control se editó de verdad (estado *dirty* del CONTROL, no del
  formulario) o si esa clave ya existía en el mapa original. La UI SHALL marcar visiblemente que el
  contenido mostrado es una guía del idioma base y no una traducción existente.
- **El idioma base no se borra por la puerta de atrás.** Vaciar el control SHALL seguir eliminando la
  clave del locale para locales NO base. Para el idioma base, la eliminación SHALL permitirse solo si
  deja el campo sin ninguna traducción; si quedan otras, el submit SHALL rechazarse con un mensaje
  claro. La única vía sancionada para eliminar una traducción no base sigue siendo "Borrar traducción".
- **La pantalla dice qué idioma edita.** Al editar o crear la traducción de un locale (`:langId` en
  la ruta), la cabecera SHALL mostrar bandera + nombre del idioma, reutilizando `LangService.panel()`
  y `langFlagIconName` (los mismos que ya usa la celda del listado), sin introducir un segundo
  catálogo.
- **El icono destaca por `environment.lang.langs`.** `hasMissingTranslation()` SHALL dejar de filtrar
  por `lang.isActive`: la activación para el panel y para la gestión de traducciones es
  `environment.lang.langs`, resuelta ya por `LangService.panel()`.
- **Alcance por estrategia**: los defectos 1 y 2 son de la estrategia `embedded` (el merge del mapa
  vive en el form); los defectos 3 y 4 son comunes a `embedded` y `table` (cabecera y celda de
  listado). Se verifica explícitamente el comportamiento equivalente de `table` (piloto
  `common/country`) antes de dar por cerrado el 1.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `data-i18n-management-ui`: se añade el contrato de la guía no persistida, se cierra la puerta
  trasera de borrado del idioma base, se fija el indicador de idioma en edición y se pinta con un
  escenario propio que el destacado del icono se gobierna por `environment.lang.langs` y no por
  `isActive`.

## Business rules affected

- `BR-COMMON-LANG-002` — **mantiene**. El change no altera la regla: la hace cumplir. El gate por
  `isActive` de `hasMissingTranslation()` es hoy una violación del caso 2 de su tabla exhaustiva
  ("`environment.lang.langs` contiene el idioma + `isActive: false` ⇒ aparece igualmente"); tras el
  cambio, panel, desplegable y destacado del icono comparten la misma fuente de activación.
- `BR-TOOLS-CUSTOM-FIELD-005` — **mantiene**. Se cita porque los módulos testigo son los de campos
  personalizados y el `code` inmutable convive con el `label` traducible en el mismo formulario; el
  change no toca esa invariante ni el guard que la aplica.

Ninguna regla nueva.

## Harness rules applicable

- `HR-CODEGEN-001` (blocking) — **COMPLY**. El arreglo va a la plantilla `.eta`, no a las cuatro
  copias generadas en el consumidor; los ficheros generados se reconcilian por `.origin` en el
  siguiente `catalyst generate`, que es exactamente el mecanismo que la regla describe.
- `HR-MODES-001` (informational) — **COMPLY**. El defecto es upstream y ya está replicado en cuatro
  módulos: el camino correcto es Framework mode (cambio en el codegen), no un parche por módulo.
- `HR-PERSISTENCE-001` (blocking) — **COMPLY**, sin cambios. El delta de persistencia lo sigue
  calculando `Obj.diffAtomic` en el handler de update; este change solo altera QUÉ mapa envía el
  formulario, no cómo se computa el delta. Un mapa con una clave menos sigue viajando entero
  (semántica atómica del jsonb), que es justo lo que hace correcto el punto 2.

## Impact

- **Código (generador)**:
  `packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`
  (init de la guía + merge de `submit()`),
  `.../features/__module_name__-list-translations-cell.component.ts.eta` (gate del icono),
  `.../features/__module_name__-detail.component.ts.eta` y
  `packages/cli/src/templates/codegen/partials/form/{view-frame,view-frame-tabbed,dialog-frame}.eta`
  (indicador de idioma en cabecera). Tests en `packages/cli/test/**`
  (runner: `pnpm --dir packages/cli test`).
- **i18n del panel**: claves nuevas para el mensaje de guía y para el error de borrado del idioma
  base. Se siembran por el mismo camino que el resto de claves generadas
  (`generateFrontTranslations`), sin sobrescribir valores editados a mano.
- **Apps ya generadas**: cuatro módulos (`common/country`, `tools/custom-field-group`,
  `tools/custom-field-definition`, `tools/custom-field-option`) propondrán `.origin` en el siguiente
  `catalyst generate`. Lo esperado es **aceptar**; `custom-field-option` arrastra además
  personalizaciones recientes, así que su `.origin` se revisa hunk a hunk.
- **Datos ya corrompidos**: este change impide crear traducciones falsas nuevas, pero **no limpia**
  las que ya se hayan persistido (una traducción idéntica al texto base no se puede distinguir de una
  traducción legítimamente idéntica). No se propone migración de datos; se documenta la limitación.
- **Espejo del scaffold**: se toca solo `src/templates/codegen/**`, que no es territorio del packager;
  aun así las tasks verifican que `node scripts/packager/publish.mjs` no produce cambios.
- **Sin impacto cross-repo**: no se edita `aurora-json-schema` (ningún vocabulario YAML nuevo).
