# Tasks — SPEC-18 Boolean cell dispatch

## 1. Frontend lib — `BooleanCell` shared component

- [x] 1.1 Crear carpeta `aurora-catalyst/frontend/src/@aurora/components/data-table/cells/`.
- [x] 1.2 Implementar `cells/boolean-cell.component.ts` con el contrato del SPEC: genérico `<T>`, `injectFlexRenderContext<CellContext<T, boolean>>`, inputs `trueIcon`/`falseIcon`/`trueClass`/`falseClass` con defaults (`lucideCheck`/`lucideMinus`, `text-emerald-600`/`text-muted-foreground/60`), template `<ng-icon>` con `[name]`/`[class]`/`[attr.aria-label]` bindings, `OnPush`, `provideIcons({ lucideCheck, lucideMinus })`.
- [x] 1.3 Crear `cells/index.ts` re-exportando `BooleanCell` (barrel).
- [x] 1.4 Actualizar `data-table/index.ts` para re-exportar `cells/`.
- [x] 1.5 Verificar que el alias `@aurora` resuelve `BooleanCell` (ej. `import { BooleanCell } from '@aurora'` desde un módulo cualquiera compila sin warning). _Verificado por inspección del barrel chain `@aurora` → `components` → `data-table` → `cells` → `boolean-cell.component`._

## 2. Codegen — `__module_name__.columns.ts.eta`

- [x] 2.1 Detectar en setup `hasBooleanProperty`: existe alguna `property` con `type === it.propertyType.BOOLEAN` que no sea ID ni many-to-one.
- [x] 2.2 Añadir imports condicionales vía `it.gen.importManager()`: cuando `hasBooleanProperty`, incluir `flexRenderComponent` desde `@tanstack/angular-table` y `BooleanCell` desde `@aurora`.
- [x] 2.3 Añadir rama nueva en el dispatch del bucle de columnas: `else if (property.type === it.propertyType.BOOLEAN)` → emitir entry con `accessorKey`/`id` camelCase, label translation key `<bcKebab>.<modKebab>.<PropertyPascal>`, `sortable: true`, `filterable: true`, `exportable: true`, **NO `searchable`**, `cell: () => flexRenderComponent(BooleanCell)`.
- [x] 2.4 Mantener prioridad de ramas: many-to-one > BOOLEAN > resto-no-ID. Coexistencia con SPEC-17 (FK columns) verificada — un mismo aggregate puede emitir ambas en su orden YAML.
- [x] 2.5 Aggregates sin booleans (ej. `iam/permission`, `iam/role`) regeneran byte-idéntico al pre-SPEC-18.

## 3. Migración — `iam/tenant`

- [x] 3.1 Regenerar `iam/tenant`. Esperado: `[FILE OVERWRITE]` con `.origin` para `tenant.columns.ts` (el archivo actual usa `TenantListActiveCell`, hand-customizado vs nuevo template).
- [x] 3.2 Aceptar el `.origin` review. Verificar que `tenant.columns.ts` queda con `import { BooleanCell } from '@aurora'` y `cell: () => flexRenderComponent(BooleanCell)` para `isActive`.
- [x] 3.3 Eliminar manualmente `aurora-catalyst/frontend/src/app/domains/admin/bounded-contexts/iam/tenant/features/tenant-list-active-cell.component.ts`.
- [x] 3.4 Verificar que ningún archivo del módulo importa ya `TenantListActiveCell` (búsqueda `rg "TenantListActiveCell"` debe devolver vacío).

## 4. CLAUDE.md doc update

- [x] 4.1 Añadir sección **"Cells folder convention (SPEC-18)"** en `aurora-catalyst-cli/CLAUDE.md` documentando la separación `cells/` (formato/visualización) vs `components/` (chrome interactivo + selection).
- [x] 4.2 Añadir sección **"Boolean cell dispatch (SPEC-18)"** documentando: dispatch implícito por `property.type === 'boolean'`, defaults visuales, override per-instance vía edit del `.columns.ts` + `.origin` review.
- [x] 4.3 Añadir **migration note SPEC-18**: módulos con boolean regenerados disparan `.origin` review en primer regen. `iam/tenant` documentado como caso resuelto en este SPEC.

## 5. Smoke validation (manual)

- [x] 5.1 Lanzar dev server frontend y abrir lista de tenants. Verificar columna `IsActive` con icono check verde para activos / minus muted para inactivos.
- [x] 5.2 Verificar `aria-label` en el `<ng-icon>` (devtools accessibility tree muestra `'true'` / `'false'`).
- [x] 5.3 Filter dropdown en columna `IsActive` ofrece toggle SI/NO funcional.
- [x] 5.4 Sort por `IsActive` funcional.
- [x] 5.5 Regen de `iam/permission` (sin booleans) → diff vacío, byte-idéntico.
- [ ] 5.6 Override manual: editar una columna boolean en `tenant.columns.ts` con `inputs: { trueIcon: 'lucideLock', trueClass: 'text-amber-600' }`, recargar lista, verificar render custom. Restaurar tras la verificación. _Diferido — no bloqueante para archive._

## 6. Limpieza

- [x] 6.1 Lockfile `blueprint/iam/.locks/front/tenant.lock.json` actualizado tras aceptar el `.origin` (sin warnings de regen). _Verificado: lockfile contiene solo el path del `tenant.columns.ts` (generado); el archivo borrado `tenant-list-active-cell.component.ts` era hand-authored, no estaba lock-tracked, así que no deja huérfanos._
- [ ] 6.2 Confirmar que `archive` mueve la SPEC sin `.origin` huérfanos en el árbol del frontend.
