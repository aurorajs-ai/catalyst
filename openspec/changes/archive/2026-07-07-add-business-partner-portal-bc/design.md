# Design — add-business-partner-portal-bc

## Context

El BC `business-partner-portal` existe completo en el repo legacy `aurora` (código generado por el CLI legacy + customizaciones a mano) y en `aurora-catalyst` solo como esquemas (`blueprint/business-partner-portal/`, sincronizados en junio con el formato moderno, sin código generado). El inventario del legacy (exploración de esta sesión) identificó: 9 módulos CRUD estándar regenerables, un módulo (`partner-address`) bloqueado por el BC `common`, aprovisionamiento IAM custom en handlers (follow-up 1), un flujo documental custom en supplier-document (follow-up 2), 3 key-values de configuración, 2 business rules formales y código muerto no portable.

Restricciones: Solution mode (consumir el CLI, no cambiarlo); catalyst usa Drizzle/standalone-Angular/domains — el código legacy (Sequelize, modules/admin/apps) NO se copia, se regenera.

## Goals / Non-Goals

**Goals:**

- Esquemas de fase 1 conciliados con legacy como verdad, en formato catalyst.
- 9 módulos generados y operativos (build verde, seeds idempotentes, navegación e i18n completos).
- Scaffolds de los `additionalApis` de supplier-document listos para recibir la lógica del follow-up 2.
- Catálogo de business rules del BC importado.

**Non-Goals:**

- `partner-address` y todo lo que dependa del BC `common` (fase 2).
- Lógica de aprovisionamiento IAM (follow-up `add-bpp-iam-provisioning`) y del flujo documental (follow-up `add-bpp-supplier-document-flow`).
- Portar código legacy literal (Sequelize/estructura antigua) o el código muerto (`purchase-invoice/`, `sales-invoice/` antiguos).
- Asignar permisos a roles (manual vía panel IAM, convención del proyecto).

## Decisions

### D1 — Conciliación quirúrgica de esquemas, no copia total

Los YAML de catalyst ya están modernizados (`widget`, `dateTime`, `rawSql`); copiar los de legacy encima desharía esa modernización. Se aplican ediciones puntuales: en `supplier-document.aurora.yaml` el enum `VALIDATED` y su descripción (única divergencia semántica detectada por diff); en `CONTEXT.md` fusión manual marcando como aspiracional lo no implementado (validaciones de upload, `SENT_TO_SAP`). Alternativa descartada: copiar legacy y re-modernizar — más trabajo y riesgo de regresión de formato.

### D2 — Quitar el campo `addresses` en vez de comentarlo

Se elimina el bloque completo del campo en `business-partner.aurora.yaml`. Un bloque comentado no sobrevive con garantías a herramientas que reserialicen el YAML, y la fuente para restaurarlo en fase 2 es el propio legacy + este design (queda registrado aquí y en memoria persistente). Alternativa descartada: mantener el campo y excluir solo la generación de `partner-address` — el detail/DTOs de `business-partner` emitirían referencias a un módulo inexistente y el build fallaría.

### D3 — Generación módulo a módulo con auditoría de seed

`catalyst generate` por módulo en orden de dependencia (primero catálogos sin FK: `payment-mode`; después `business-partner`; luego los dependientes). Gotchas conocidos del generador (memoria del proyecto): la regeneración sin `--force` es no-op silencioso (aquí es primera generación, riesgo bajo); el seed puede colapsar permisos — se audita el seed emitido de cada módulo antes de ejecutarlo; los seeds usan `roleIds: []` a propósito. El detalle operativo del CLI se resuelve en apply con el skill `catalyst-cli`.

### D4 — Relación 1:1 `business-partner → IamTenant`: verificar, no asumir

El esquema declara una relación cross-BC declarativa con `iam/tenant`. Punto de vigilancia en apply: (a) cómo materializa el generador esa relación (si emitiera un import directo `@app/business-partner-portal → @app/iam`, se evalúa contra HR-BRIDGES-001 antes de aceptar el módulo — el código generado define la línea base, pero una violación de regla `blocking` se escala, no se silencia); (b) drift conocido del codegen con one-to-one (memoria `project_codegen_one_to_one_drift`): el CLI puede emitir la relación como escalar en fields/columns/form y romper la edición por subselección GraphQL — si aparece, se aplica el fix manual documentado (expandir subcampos, `accessorFn` nullable, retirar control muerto).

### D5 — Key-values y tipos compartidos: única pieza escrita a mano

Se porta el enum `BusinessPartnerKeys` (3 claves) a la ubicación equivalente del BC en catalyst y se añaden las 3 entradas al seed. Son constantes sin lógica: exención objetiva de TDD (sin comportamiento que testear; el resto del change es código `@aurora-catalyst-generated`). Verificación: build + tests generados + seed idempotente. Runner backend: `pnpm --filter aurora-back test` (scoped al BC); frontend: `pnpm --filter aurora-front build` (el `tsc --noEmit` del front es no-op, memoria del proyecto).

### D6 — i18n completo desde el día uno

El generador solo emite `No<EntityPlural>Found` para algunos módulos (gap conocido, memoria `project_codegen_no_xxx_found_i18n`); tras generar se auditan las claves de los 9 módulos en los JSON de i18n y se completan las que falten, en todos los idiomas de la app.

### D7 — Verificación del change: /code-review (tier Medium)

Este change es generación estándar + ediciones de esquema + constantes: Medium. Gate final: `/code-review` en contexto fresco (un pase), auditando además la calidad de los tests generados que se toquen. Los follow-ups (Complex: cross-BC, lógica custom) llevarán `judgment-day`. Superficie de seguridad: no se toca — los endpoints generados nacen guardados por `@Auth` estándar y no hay auth/secrets/uploads con lógica en este change (los uploads llegan en el follow-up 2, que SÍ pasará `/security-review`).

### D8 — Business rules: importación verbatim, sin `/business-rules:promote`

El promote crea scaffolds `proposed` con `[VERIFICAR]` para reglas nuevas; aquí las reglas ya existen redactadas y activas en legacy. Se copia el fichero, se anota que `### Implementa` apunta a código del follow-up 2, y se regenera el índice (`pnpm br:generate`). Desviación deliberada de la guía de tasks del config (que asume reglas nuevas por crystallizar), registrada aquí para auditoría.

## Risks / Trade-offs

- [El generador emite la relación 1:1 con IamTenant de forma que viola HR-BRIDGES-001 o con el drift one-to-one] → D4: verificación explícita post-generación; escalar al usuario si hay violación blocking; fix manual documentado para el drift.
- [Seeds regenerables con identidad `row_id` recurrente o permisos colapsados] → auditoría del seed por módulo antes de ejecutar (D3); seed idempotente exigido por spec.
- [El build prod del frontend ya falla por presupuesto del bundle inicial (preexistente, 1.64MB > 1.50MB)] → no confundir con regresión de este change; se verifica con build dev/test y se compara el error con el estado previo.
- [Drift silencioso futuro entre los YAML de legacy y catalyst mientras convivan] → mitigación parcial: este change deja catalyst como fuente de verdad del BC para fase 1; el equipo no debe editar más los YAML legacy de los 9 módulos migrados.
- [Los scaffolds de additionalApis quedan expuestos sin lógica hasta el follow-up 2] → aceptable: responden guardados por permiso y sin efectos; el follow-up 2 es el siguiente change de la cadena.

## Migration Plan

1. Editar esquemas (D1, D2) y validar contra el JSON schema de aurora.
2. Generar los 9 módulos backend + frontend (D3), auditando seed y relación 1:1 (D4).
3. Portar enum de key-values + seed (D5); completar i18n (D6); curar navegación.
4. Importar business rules + `pnpm br:generate` (D8).
5. Build + tests scoped + seed en entorno local; smoke de listados.
6. `/code-review` en contexto fresco (D7); fixes confirmados.

Rollback: el change solo añade superficie nueva (árboles nuevos + 3 ediciones de esquema); revertir = revertir el commit (las tablas creadas en local se descartan con el reset habitual de BD de desarrollo).

## Open Questions

- **Curación del menú**: legacy solo mostraba en navegación algunos módulos (los invoice y payment-collection-mode tenían ruta pero no entrada de menú). ¿Replicamos ese menú mínimo o dejamos las entradas de los 9 módulos que emite el generador (gateadas por permiso)? Se decidirá con el usuario durante apply al curar la navegación; default propuesto: entradas de los 9 (los permisos ya controlan visibilidad).
- **UUIDs de permisos**: el seed legacy fija UUIDs por permiso. Al regenerar en catalyst nacen UUIDs nuevos; no hay datos previos en catalyst que preservar, así que se aceptan los nuevos (sin acción). Solo sería relevante si se planease sincronizar datos entre ambos entornos.
