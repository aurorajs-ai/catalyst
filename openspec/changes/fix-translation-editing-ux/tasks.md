## 1. Preparación

- [ ] 1.1 `pnpm --dir packages/cli install` (una vez por worktree) y `pnpm --dir packages/cli test`
      en verde; anotar el recuento de tests de partida.
- [ ] 1.2 Fijar los cuatro módulos testigo del consumidor y su estado actual
      (`common/country` — estrategia `table`; `tools/custom-field-group`,
      `tools/custom-field-definition`, `tools/custom-field-option` — estrategia `embedded`), para
      poder contrastar el `.origin` de cada uno al final.
- [ ] 1.3 Verificar en `common/country` (piloto `table`) si el defecto 1 se reproduce también ahí —
      la guía la sirve el backend vía `Content-Language`, no el merge del cliente. Anotar el
      resultado: decide si el escenario "table exhibe el mismo comportamiento observable" del spec se
      satisface sin tocar nada o requiere trabajo adicional en esa rama de la plantilla.

## 2. Icono de traducción ausente (defecto 4)

- [ ] 2.1 **Test primero (rojo)**: test de emisión sobre
      `__module_name__-list-translations-cell.component.ts.eta` aseverando que
      `hasMissingTranslation()` NO filtra por `lang.isActive` y sí consulta `langService.panel()`.
      Ver fallar.
- [ ] 2.2 Eliminar la condición `lang.isActive &&` de `hasMissingTranslation()`. Verde.
- [ ] 2.3 Comprobar que el componente queda internamente coherente: `isTranslated` (desplegable) y
      `hasMissingTranslation` (icono) comparten ahora la misma fuente de activación.

## 3. Guía no persistida (defecto 1)

- [ ] 3.1 **Test primero (rojo)**: tests de emisión sobre
      `__module_name__-form.component.ts.eta` con un fixture de campo `isI18n` — el `submit()`
      emitido debe gatear la escritura de la clave del locale por el *dirty* del CONTROL
      (`signalForm.<campo>().dirty()`) o por la preexistencia de la clave en el mapa original.
      Añadir el caso complementario (clave preexistente ⇒ se conserva sin reescribir) para que el
      test no pase por vacuidad. Ver fallar.
- [ ] 3.2 Reescribir el merge de `submit()` en la plantilla según D1, conservando el init de la guía
      (`map[editLang()] ?? map[base] ?? default`) intacto.
- [ ] 3.3 Emitir el aviso de guía junto al control cuando el locale en edición no exista en el mapa,
      con clave i18n propia. Verde.
- [ ] 3.4 Sembrar la clave nueva por `generateFrontTranslations` en `es` y `en`, con el patrón
      idempotente existente (no pisar valores editados a mano).

## 4. El idioma base no se borra por la puerta de atrás (defecto 2)

- [ ] 4.1 **Test primero (rojo)**: tests de emisión sobre la misma plantilla con dos fixtures
      (`isI18n` + `nullable: true` y `isI18n` + `nullable: false`) cubriendo las tres filas de la
      tabla de D2 — locale no base vaciado ⇒ se elimina la clave; base vaciado con otras
      traducciones ⇒ envío rechazado; base vaciado sin otras traducciones ⇒ se elimina. Ver fallar
      las dos últimas.
- [ ] 4.2 Implementar la acotación en el merge de `submit()` (rama de eliminación gobernada por
      `editLang() === environment.lang.base` y por si quedan otras claves en el mapa del campo).
- [ ] 4.3 Emitir el mensaje de error que nombra el idioma base como obligatorio, con clave i18n
      propia sembrada como en 3.4. Verde.
- [ ] 4.4 Verificar que un campo `isI18n` con `nullable: false` sigue bloqueándose antes por el
      `required(path.<campo>)` que ya emite `getSignalFormValidators` — la acotación nueva no debe
      duplicar esa validación ni contradecirla.

## 5. Idioma en edición visible (defecto 3)

- [ ] 5.1 **Test primero (rojo)**: tests de emisión sobre
      `__module_name__-detail.component.ts.eta` y los tres frames
      (`view-frame.eta`, `view-frame-tabbed.eta`, `dialog-frame.eta`) — con `it.isI18n` debe emitirse
      el computed de metadatos del idioma (nombre + icono de bandera) SIEMPRE que haya `:langId`, no
      solo cuando se emite el botón de borrar traducción, y la cabecera debe referenciarlo. Ver fallar.
- [ ] 5.2 Generalizar en el detail la resolución que hoy hace `deleteTranslationLangName` a un único
      computed reutilizable (`LangService.panel()` + `langFlagIconName`), y hacer que el diálogo de
      borrado consuma ese mismo computed — una sola resolución, no dos.
- [ ] 5.3 Pintar bandera + nombre en la cabecera de los tres frames, respetando el patrón de cabecera
      de página del proyecto (icono + título + subtítulo). Verde.
- [ ] 5.4 Confirmar que el `*-form.component.ts` NO inyecta `LangService`: sigue siendo hoja tonta
      (`initial`/`mode`/`editLang` de entrada, `save`/`cancel` de salida).

## 6. Verificación sobre el consumidor

- [ ] 6.1 `pnpm --dir packages/cli build` y regenerar los cuatro módulos testigo con el binario de
      ESTE worktree (`node packages/cli/bin/run.js`, no el `catalyst` enlazado).
- [ ] 6.2 Triage de los `.origin` (`catalyst origin list --json` + `diff`), documentando la decisión
      módulo a módulo. Lo esperado es **aceptar**; `tools/custom-field-option` arrastra
      personalización reciente y se revisa hunk a hunk.
- [ ] 6.3 Smoke manual sobre `tools/custom-field-option` (el módulo del juicio original), recorriendo
      los cuatro defectos: abrir una traducción ausente y guardar sin editarla (no debe persistirse ni
      apagarse el icono); vaciar el campo editando en el idioma base con otra traducción viva (debe
      rechazarse); comprobar bandera + nombre en la cabecera; y comprobar el destacado del icono con
      un idioma del environment marcado `isActive: false` en el catálogo.
- [ ] 6.4 Verificar que las claves i18n nuevas resuelven en `es` y `en` (no aparece la clave cruda en
      pantalla).
- [ ] 6.5 `pnpm --filter aurora-front build` sobre el consumidor regenerado (no `tsc --noEmit`, que es
      no-op en este frontend).

## 7. Espejo del scaffold y cierre en el CLI

- [ ] 7.1 `node scripts/packager/publish.mjs` y comprobar con `git status` que
      `packages/cli/src/templates/{backend,frontend,monorepo}` NO cambia (este change toca solo
      `src/templates/codegen/**`). Si cambiara, parar: se ha tocado algo espejado sin querer.
- [ ] 7.2 `pnpm --dir packages/cli test` completo en verde, sin regresiones respecto al recuento de 1.1.

## 8. Quality gates

> Gate de seguridad: **no aplica**. El diff toca plantillas de UI de traducción de datos; no toca
> autenticación/autorización, secretos, endpoints nuevos, subidas de fichero, queries crudas ni
> manejo de tokens/sesión.

- [ ] 8.1 `judgment-day` (revisión dual ciega en contexto fresco, skills inyectadas por ruta) sobre el
      diff completo, ANTES del commit/PR. La revisión debe juzgar la CALIDAD de los tests por
      mutación: restaurar el `lang.isActive` debe romper 2.1; quitar el gate por *dirty* debe romper
      3.1; quitar la acotación del idioma base debe romper 4.1. Un test que pase igualmente es un
      hallazgo a corregir.
- [ ] 8.2 Corregir los hallazgos confirmados y re-juzgar hasta APPROVED.

## 9. Post-archive

- [ ] 9.1 Registrar en el memo de archive la limitación conocida: las traducciones falsas ya
      persistidas NO se limpian, y son indistinguibles de una traducción legítimamente idéntica al
      texto base. Los cuatro módulos afectados son catálogos pequeños y admiten revisión manual.
- [ ] 9.2 Registrar como follow-up el enforcement server-side de la obligatoriedad del idioma base
      (Open question 1 del design, candidato: `CoreI18nEmbeddedService`) — este change solo cierra el
      lado cliente.
