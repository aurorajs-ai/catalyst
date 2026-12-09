## Context

La exploración completa de SPEC-06 se cerró el 2026-04-23. Decisiones, diagramas, comparativas y rationale de cada opción descartada viven en la memoria del proyecto:

- **`project_spec06_relationship_components.md`** — fuente de verdad de las decisiones arquitectónicas. Resumen: componentes puros input/output sin CVA (migración a Signal Forms en 1-2 meses), composición sobre `@aurora/components/data-table`, `grid-elements-manager` = events only, slugs legacy-aligned, spartan-ng Helm + Brain como base.

Este `design.md` NO repite ese contenido. Actúa de complemento con las decisiones tácticas que emergen al bajar al código.

## Goals / Non-Goals

**Goals** (restricted to implementation-level; arquitectónicos en memoria):

- 4 componentes completos con contrato homogéneo input/output.
- Stories co-located con al menos 5 estados cada una (default, empty, loading, with-value, disabled).
- Test unitario para `grid-select-element`.
- Zero regresiones en el frontend existente.

**Non-Goals** (reiterados desde la exploración, por claridad):

- Adopción en `form-body.eta` del generador → SPEC-09.
- Extracción de `*-form.component.ts` por aggregate → SPEC-08.
- Actualización del ruleset de `catalyst-form-composer-auditor` → SPEC-09.
- Implementar `ControlValueAccessor` → descartado.
- Integración con Signal Forms hoy → esperamos a la migración explícita del proyecto.

## Decisions

### Decisión 1: Shape `Option` única compartida

```typescript
export interface Option<T = string> {
  value: T;
  label: string;
  disabled?: boolean;
}
```

Ubicación: `frontend/src/@aurora/components/types.ts`. Reutilizada por `async-select-search`. Los otros 3 `grid-*` reciben `Entity[]` directo (genéricos) porque el data-table ya tiene su propio modelo de columnas y no necesita esta shape.

**Alternativa descartada:** Shape más rica (`group`, `description`, `icon`). Ninguno de los casos actuales en blueprint lo pide; se añade si aparece la necesidad.

### Decisión 2: Debounce interno en `async-select-search`, no controlado

El componente debouncea internamente el `searchChange` con 300ms. El host NO controla el debounce. Motivo: simplicidad y consistencia UX entre consumidores.

**Alternativa descartada:** Input `debounceMs: number` opcional. Añade superficie sin ganancia real; todos los casos querrían 300ms.

### Decisión 3: Confirmación de delete dentro del manager

Click Delete abre `hlm-alert-dialog` de confirmación antes de emitir `deleteRequested` + `valueChange`. El consumer NO tiene que orquestar la confirmación. Motivo: delete es destructivo, la confirmación es universal y el diálogo lo pone fácil el manager.

**Alternativa descartada:** Emitir `deleteRequested` directo y dejar al consumer manejar confirmación. Rompe la simetría "manager pide events" vs "manager no hace UX"; la confirmación es UX intrínseca al delete.

### Decisión 4: `grid-select-multiple-elements` con estado intermedio en dialog

Mientras el dialog está abierto, la selección es estado local del componente. Al Apply, emite `valueChange` con el array final. Al Cancel, revierte a `value` original. Motivo: UX estándar de "pick con dialog" en aplicaciones empresariales. Evita emitir valueChange por cada click.

**Alternativa descartada:** Emitir valueChange en cada toggle. Más reactivo pero genera N notificaciones al parent form innecesariamente; típicamente el parent solo quiere el resultado final.

### Decisión 5: `grid-select-element` como tabla-dialog, no dropdown grande

El slug `grid-select-element` es para el caso "many-to-one donde prefiero tabla con columnas". Si el caso es "many-to-one con muchas opciones" → usar `async-select-search`. Si es "many-to-one con pocas opciones" → usar `<hlm-select>` directo sin wrapper. El `grid-select-element` rellena el nicho "quiero tabla para diferenciar opciones por varias columnas".

### Decisión 6: Content projection para custom cells en los 3 `grid-*`

Los 3 `grid-*` aceptan `<ng-template>` proyectado para cells custom, igual que el `aurora-data-table` ya hace. Pasa por composición, no se reinventa. El consumer puede customizar cómo se pinta una fila en el dialog sin que el componente lo sepa.

### Decisión 7: Sin `i18n` interno

Labels, placeholders, mensajes (`emptyMessage`, `errorMessage`, "No results", "Apply", "Cancel") se pasan como inputs ya traducidos. El componente no toca transloco. Motivo: coherente con el resto de `@aurora/components` (el host traduce con `*transloco`).

## Risks / Trade-offs

- **Stories como smoke test único**: para 3 de 4 componentes no hay test unitario. Stories son la garantía de que el componente renderiza. Si las stories se rompen silenciosamente, nos enteramos cuando alguien lo use. Mitigación: storybook tiene builder validado en SPEC-02; regresiones de render salen al build.
- **Boilerplate en el consumer del manager**: 6-10 líneas extra de template. Aceptado.
- **No-CVA fricciona el `formControlName` idiom**: el consumer escribe `[value]="form.controls.x.value"` + `(valueChange)="form.controls.x.setValue($event)"` en vez de `formControlName="x"`. Trade-off consciente a favor de Signal Forms futuro.

## Migration Plan

No hay. Change puramente additive. Los consumidores existentes no se ven afectados. Adoptarán los componentes cuando SPEC-09 los meta en el generador o cuando el dev elija usarlos a mano.

## Open Questions

Ninguna pendiente de respuesta del usuario. Las dudas que emerjan al codear (p. ej. configuración exacta de hlm-combobox) son resolubles inline contra el código y la doc de spartan-ng.
