## Context

El módulo frontend `o-auth/client` se generó con el catalyst-cli y emitió un
`client-form.component.ts` que ya conoce el `FormControl` `scopeOptions` pero no lo renderiza.
La causa raíz es que en `blueprint/o-auth/client.aurora.yaml` el campo se declaró como
`array<varchar> nullable` SIN bloque `widget:`, y el codegen ignora los campos sin widget al
emitir el template. El catálogo de scopes disponibles (`OAuthScope`) ya está modelado en otro
aggregate (`scope.aurora.yaml`) con campos `code`/`name` y tiene su propio módulo en el
frontend con data-access, por lo que la pieza que falta es el cableado entre ambos lados.

Restricciones:

- Modo de desarrollo `Solution`: no se modifica el codegen ni se introducen abstracciones
  nuevas. Los archivos `@aurora-catalyst-generated` se editan directamente.
- El `MultipleSearchSelectComponent` y `ToOptionsPipe` ya están en uso en el mismo form para
  `applications`, lo que da un patrón replicable parcialmente.
- `ToOptionsPipe.transform()` hardcodea `value: item.id`. No se puede reutilizar para un caso
  donde el valor a persistir NO es un ID sino un código.
- Memoria de proyecto (`project_spec08_form_extraction`): los form components deben ser
  DUMB: `input<...>()` + `output(save|cancel)`. El host orquesta los catálogos.
- Memoria de proyecto (`project_form_default_bug_post_refactor`): el effect que dispara
  `signalForm.reset({...init})` puede sobrescribir defaults con `undefined`. Aquí el riesgo
  es bajo porque `scopeOptions` viene del backend como `string[] | null`, no como booleano.

## Goals / Non-Goals

**Goals:**

- Restaurar la paridad funcional con la versión legacy: poder seleccionar uno o varios scopes
  para un `OAuthClient` desde el form de detalle.
- Mantener el componente `<au-client-form>` DUMB; el host carga y mapea el catálogo.
- Dejar el intent declarado en el YAML del schema, aunque el codegen actual no sepa procesarlo.
- Cero regresiones en el resto del form (grant type, applications, name, secret, URLs, TTLs,
  flags).

**Non-Goals:**

- NO se modifica el backend ni el GraphQL del `OAuthClient` (el campo ya existe y se persiste).
- NO se generaliza `ToOptionsPipe` con `valueKey` opcional. Si en el futuro surgen más casos
  `array<string>` con catálogo en otro aggregate, se abre un change separado en Framework
  mode.
- NO se extiende el codegen del catalyst-cli para soportar este caso (multi-select alimentado
  por otro aggregate). El intent queda en el YAML como nota viva.
- NO se introduce UX adicional para distinguir `[]` de `NULL`. Ambas semánticas se equiparan
  a "sin restricciones" a nivel UI. Si el backend distingue (filtrado en `findAll`, autorización
  en runtime), está fuera de alcance.
- NO se corrige el typo `accessTokenLifetimeSecondsDe` presente en el working tree. Es un
  defecto independiente.

## Decisions

### 1. Carga del catálogo — eager via resolver de ruta

**Decisión:** ampliar `data-access/client.resolvers.ts` para que, junto a la carga del client
y de los applications, dispare la query de `OAuthScope[]` y exponga el resultado en el route
data.

**Por qué:**
- Replica el patrón ya establecido para `applications`, sin introducir un patrón nuevo.
- Sin loading spinner visible: el diálogo abre con catálogos listos.
- El catálogo de scopes en este sistema es pequeño (decenas como mucho); el coste de carga es
  irrelevante.

**Alternativas descartadas:**

| Alternativa | Por qué no |
|---|---|
| Composable on-demand al abrir el diálogo | Introduce un flash de spinner solo para este campo. Incoherente con el resto del form. |
| Resolver global compartido a nivel de BC | Más reutilizable pero prematuro: hoy solo este form lo necesita. Si más módulos lo requieren, se promueve. |
| Cache propia en `ScopeService` con `BehaviorSubject` | Patrón legacy. La nueva arquitectura usa signals + resolvers; no se reabre esa puerta. |

### 2. Adaptador `OAuthScope[] → Option[]` — mapping inline en el host

**Decisión:** en `client-detail.component.ts`, construir el `Option[]` con
`scopes.map(s => ({ value: s.code, label: `[${s.code}] ${s.name}` }))` y pasarlo al
`<au-client-form>` como input.

**Por qué:**
- `ToOptionsPipe` hardcodea `value: item.id`. Para este caso el valor a persistir es el
  `code`, no el `id`.
- Solution mode prefiere mapping local sobre extender la utilería compartida.
- El form se mantiene DUMB: solo recibe `Option[]`, no necesita conocer el shape de
  `OAuthScope`.

**Alternativas descartadas:**

| Alternativa | Por qué no |
|---|---|
| Extender `ToOptionsPipe` con `valueKey` opcional | Es trabajo de Framework mode. Si reaparece el patrón se evalúa entonces. |
| Crear pipe nuevo `toCodeOptions` | Duplicaría responsabilidad; cuando se generalice el pipe principal este desaparece. |
| Pasar `OAuthScope[]` crudo al form + computed interno | Acopla el form al shape del aggregate. Contradice la memoria SPEC-08 sobre forms DUMB. |

### 3. Shape del input al form — `Option[]`, no `OAuthScope[]`

**Decisión:** añadir al `<au-client-form>` un input
`scopeOptions = input<Option[]>([])`.

**Por qué:**
- Memoria `project_spec08_form_extraction`: forms DUMB con `[initial]+[mode]`. El form no
  conoce `OAuthScope`.
- Inconsistente con `applicationOptions: input<OAuthApplication[]>([])` actual, pero esa
  inconsistencia es razonable: en `applications` el form sigue dependiendo del id (que es lo
  que `toOptions` extrae), aquí depende del code (que el pipe no sabe extraer). Cuando se
  generalice el pipe en Framework mode se podrá uniformar.

**Alternativa descartada:**

`input<OAuthScope[]>` + computed interno — acopla el form al aggregate; el computed sería
puro trabajo de adaptación que ya hace el host.

### 4. Semántica de `[]` vs `NULL`

**Decisión:** la UI trabaja exclusivamente con `string[]`. `[] === NULL === "sin
restricciones"`. El form siempre envía `string[]`.

**Por qué:**
- Decisión de producto confirmada en exploración. Evita un toggle adicional ("All scopes")
  cuyo significado dual (`NULL` vs `[]`) sería confuso para el usuario.
- El backend ya tolera `string[]` vacío; el comportamiento de autorización con `[]` es
  responsabilidad del runtime, no del form.

### 5. YAML del schema — declarar widget como DOC INTENT

**Decisión:** añadir `widget: { type: multiple-search-select, span: 12 }` a `scopeOptions` en
`blueprint/o-auth/client.aurora.yaml`, sin regenerar el módulo.

**Por qué:**
- El codegen actual NO sabe construir un multi-select alimentado por otro aggregate, así que
  regenerar no produciría el resultado deseado.
- Sin embargo, declarar el intent en YAML deja al CLI (y a la siguiente iteración de Framework
  mode) la pista de qué se espera. Si más adelante el codegen aprende a manejar este caso, el
  schema ya está listo.
- La memoria `project_form_default_bug_post_refactor` y la conversación con el user confirman
  que el codegen del client está en deriva: NO regenerar aquí.

## Risks / Trade-offs

- **[Riesgo]** El `effect` que hace `signalForm.reset({ ...init })` en edit mode podría
  sobrescribir el control `scopeOptions` si `init.scopeOptions` es `null`. → **Mitigación:**
  normalizar a `[]` en el reset (`scopeOptions: init.scopeOptions ?? []`), igual que se
  normaliza `applicationIds` hoy.

- **[Riesgo]** Si el catálogo de scopes está vacío (BC recién instalado), el multi-select
  renderiza sin opciones y el usuario no entiende qué hacer. → **Mitigación:** key i18n
  `o-auth.client.NoScopes` para el empty message; el componente ya soporta `[emptyMessage]`.

- **[Riesgo]** Inconsistencia visible: `applicationOptions: input<OAuthApplication[]>` vs
  `scopeOptions: input<Option[]>`. Un futuro mantenedor podría preguntarse por qué. →
  **Mitigación:** comentario corto en el form sólo si la asimetría es ambigua; en general,
  cuando `ToOptionsPipe` se generalice, ambos se uniformarán como `Option[]`.

- **[Trade-off]** Editar el archivo `@aurora-catalyst-generated` directamente significa que
  cualquier futura regeneración del módulo machacará estos cambios. → **Mitigación:** modo
  Solution lo asume; el intent en YAML + esta change documentada permiten reproducir el
  parche tras regen. Coherente con la memoria `project_backend_codegen_drift`.

- **[Trade-off]** El typo `accessTokenLifetimeSecondsDe` en el working tree queda fuera de
  scope. → **Mitigación:** flagueado en proposal como follow-up; no debería bloquear este
  change.

## Open Questions

Ninguna. Todas las decisiones de diseño quedaron resueltas en la fase de exploración
(`/opsx:explore`) previa.
