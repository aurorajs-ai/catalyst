## Context

La gestión de traducciones de datos se emite desde tres plantillas que colaboran:

| Plantilla | Papel |
| --- | --- |
| `__module_name__-list-translations-cell.component.ts.eta` | icono + desplegable por idioma; navega a `<mod>/{new,edit}/:id/:langId` |
| `__module_name__-detail.component.ts.eta` | lee `:langId`, deriva `editLang` y `disableNotI18nFields`, resuelve el nombre del idioma (hoy solo para el diálogo de borrado) |
| `__module_name__-form.component.ts.eta` (+ `partials/form/*-frame.eta`) | control por campo `isI18n`; corta una rebanada del mapa por-locale al inicializar y la vuelve a fusionar en `submit()` |

El modelo embedded guarda TODAS las traducciones en el mismo registro (`labelI18n`: locale → valor),
así que el formulario edita **una rebanada** y tiene que reconstruir el mapa entero al guardar. Ahí
viven los dos defectos de datos (guía persistida, borrado del idioma base): el merge del cliente es
la única frontera entre "lo que el usuario quiso decir" y "lo que se persiste", y hoy no distingue
guía de contenido ni idioma base de idioma cualquiera.

Los otros dos defectos son de presentación (cabecera sin idioma) y de un gate mal copiado (icono
filtrado por `isActive`). Los cuatro se emiten a la vez y se ven a la vez; por eso van en un change.

`environment.lang` es la autoridad de activación (`BR-COMMON-LANG-002`), y `LangService.panel()` es
el ÚNICO punto donde esa intersección se resuelve. Ninguna decisión de este design puede reintroducir
una segunda fuente.

Modo: **Framework mode**. Todo vive en `packages/cli/src/templates/codegen/**`.

## Goals / Non-Goals

**Goals:**

- Que el estado de traducción que muestra la pantalla sea el estado real del dato.
- Que la invariante "el idioma base es obligatorio e imborrable" no tenga puerta trasera.
- Que el usuario sepa siempre qué idioma está editando.
- Que la activación de idiomas tenga UNA fuente en toda la UI de traducciones.

**Non-Goals:**

- **No** se retira la guía del idioma base (es diseño deliberado y útil; lo que se retira es su
  persistencia silenciosa).
- **No** se limpia el dato ya corrompido (una traducción idéntica al texto base es indistinguible de
  una traducción legítimamente idéntica — ver Riesgos).
- **No** se generaliza la celda de traducciones a `@aurora` (follow-up 10.2, otro change).
- **No** se enforza server-side la obligatoriedad del idioma base (sigue siendo la open question
  original de `data-i18n-management-ui`; este change cierra el lado cliente, ver Open Questions).

## Decisions

### D1 — La guía se distingue por el *dirty* del CONTROL, no por comparación de texto

El merge de `submit()` escribe la clave del locale si y solo si:

```
controlDirty(campo)  ||  claveYaExistíaEnElMapaOriginal(campo, editLang)
```

Signal Forms expone el estado por control (`signalForm.<campo>().dirty()`), que es exactamente el
discriminador que hace falta: la guía intacta no está *dirty*; un texto tecleado sí, aunque coincida
carácter a carácter con el idioma base.

Alternativa descartada — **comparar el valor con la guía** (`value === map[base]` ⇒ no persistir):
más simple, pero rechaza una traducción legítimamente idéntica ("Madrid" en `es` y en `en`), y falla
en silencio. Un falso negativo silencioso es peor que el defecto que arregla.

Alternativa descartada — **no pre-rellenar** y mostrar el texto base como referencia de solo lectura
bajo un control vacío (que es lo que el propio requisito ya manda para los campos NO traducibles).
Es la opción más limpia conceptualmente —vacío significa "sin traducir", sin ambigüedad— pero pierde
el "arranca desde el original y retoca", que en textos largos es la diferencia entre editar y
reescribir. Se documenta aquí porque es la alternativa seria: si el usuario prefiere esta semántica,
el cambio es menor (quitar el `?? map[base]` del init y añadir la línea de referencia) y el resto del
design se mantiene.

El aviso de guía en la UI no es cosmético: sin él, el usuario no puede saber por qué su "guardar" no
guardó nada. Va junto al control, con clave i18n propia.

### D2 — Vacío significa ausente, salvo que deje el registro traducido sin idioma base

Un par (campo, locale) tiene tres estados posibles: **ausente**, **presente con valor**, **presente
vacío**. El tercero es basura: cuenta como traducido en `translatedLocales` sin contenido, y haría
mentir al icono en el sentido contrario. Por eso se conserva la normalización actual ("vaciar
elimina la clave") y se acota **solo** para el idioma base:

| Editando | Control vaciado | ¿Quedan otras traducciones del campo? | Resultado |
| --- | --- | --- | --- |
| locale ≠ base | sí | — | se elimina la clave (comportamiento actual, correcto) |
| base | sí | sí | **submit rechazado**, mensaje nombrando el idioma base |
| base | sí | no | se elimina la clave: el campo queda sin traducciones (legal en un campo `nullable: true`) |

La tercera fila es la que evita el exceso de celo: un campo `isI18n` opcional PUEDE quedarse sin
ningún valor; lo que no puede es quedar traducido a otros idiomas y no al principal, que es
justamente el estado que la invariante del spec prohíbe.

Alternativa descartada — **marcar el control `required` siempre que `editLang === base`**: más
simple, pero contradice el `nullable: true` declarado en el YAML e impide vaciar del todo un campo
opcional. La nullabilidad gobierna el dato; la invariante gobierna la coherencia entre locales. Son
ejes distintos y no deben colapsarse.

Para un campo `isI18n` con `nullable: false` no hace falta nada nuevo: `getSignalFormValidators` ya
emite `required(path.<campo>)` y el submit se bloquea antes de llegar al merge.

### D3 — El idioma en edición se resuelve una vez en el detail y se pinta en los tres frames

El componente detail ya tiene todas las piezas: `translationLangIso6392` (leído de la ruta) y el
patrón de resolución de `deleteTranslationLangName`. Se generaliza esa resolución a un único
computed —nombre + icono de bandera, vía `LangService.panel()` y `langFlagIconName`, los mismos que
usa la celda— disponible siempre que haya `:langId`, no solo cuando el botón de borrar traducción se
emite. Los tres frames (`view-frame`, `view-frame-tabbed`, `dialog-frame`) lo pintan en la cabecera,
junto al título, respetando el patrón de cabecera de página del proyecto (icono + título +
subtítulo).

Se evita deliberadamente resolverlo en el `*-form.component.ts`: el form es una hoja tonta
(`initial`/`mode`/`editLang` de entrada, `save`/`cancel` de salida) y no debe inyectar `LangService`.

### D4 — El gate del icono se borra, no se reescribe

`hasMissingTranslation()` pasa de `panel().some((lang) => lang.isActive && !isTranslated(...))` a
`panel().some((lang) => !isTranslated(...))`. No hay que "elegir otra fuente": `panel()` YA es la
fuente correcta (intersección de `environment.lang.langs` con el catálogo, sin gate de `isActive`,
documentado en `catalyst-langs`). El defecto era una condición de más.

### D5 — Estrategia de test y runner

Runner: `pnpm --dir packages/cli test` (`pnpm --filter` no alcanza `packages/cli`). TDD en todo lo
que no sea mecánico:

- **D4**: test de emisión sobre la plantilla de la celda — el `.eta` renderizado no contiene
  `lang.isActive` y sí contiene la llamada a `panel()`. Barato y suficiente (es una condición
  booleana en una plantilla).
- **D1/D2**: tests de emisión sobre el `.eta` del form con fixtures de schema (campo `isI18n`
  `nullable: true` y `nullable: false`), aseverando la forma del merge emitido: existe el gate por
  *dirty* de control, existe la rama de rechazo para el idioma base, y **sigue existiendo** la
  eliminación para locales no base (caso complementario, para que el test no pase por vacuidad).
- **D3**: test de emisión sobre los tres frames + el detail: el computed se emite siempre que
  `it.isI18n`, y la cabecera lo referencia.

Los cuatro módulos generados del consumidor NO se testean (`HR-MODES-001`): se testea la plantilla.
La verificación en el consumidor es manual y está en las tasks (regenerar + smoke sobre
`custom-field-option`, que es el caso testigo del juicio original).

## Risks / Trade-offs

- **El dato ya corrompido se queda** → una traducción que se persistió como copia del texto base es
  indistinguible de una traducción legítima idéntica; no hay migración segura. Mitigación: se
  documenta en el memo de archive; el usuario puede revisar manualmente los cuatro módulos afectados
  (son catálogos pequeños).
- **El *dirty* por control depende de la semántica de Signal Forms** → si `dirty()` no se marcase al
  reintroducir el mismo valor, un usuario que quiera una traducción idéntica al base tendría que
  teclear algo distinto y volver atrás. Mitigación: el test de D1 debe cubrir "editar y volver al
  valor original ⇒ se persiste"; si la semántica no lo permite, la salida es la alternativa
  documentada en D1 (no pre-rellenar).
- **Cuatro `.origin` en el consumidor** → esperado y benigno; `custom-field-option` es el único con
  personalización reciente y se revisa hunk a hunk.
- **Claves i18n nuevas sin traducir** → el aviso de guía y el error de idioma base necesitan clave en
  `es`/`en`. Se siembran por `generateFrontTranslations` (que no pisa valores editados a mano); si
  faltasen, la UI mostraría la clave cruda — de ahí la task de verificación explícita.

## Open Questions

1. **¿Se enforza server-side la obligatoriedad del idioma base?** Es la open question original del
   spec `data-i18n-management-ui` ("invariante a enforcar server-side; fuente de enforcement en open
   questions del design"), y este change NO la resuelve: cierra la puerta trasera del cliente, que es
   por donde se estaba colando el borrado real. Un cliente distinto del panel (API directa, seed,
   script) sigue pudiendo dejar un registro traducido sin idioma base. Candidato natural:
   `CoreI18nEmbeddedService`, que ya valida los locales activos en los handlers de escritura. Queda
   como follow-up con destinatario conocido, no como decisión de este change.
