## Context

El generador tiene **dos motores de escritura** con contratos distintos, y solo uno de ellos está
gobernado:

| Motor | Qué escribe | Contrato |
| --- | --- | --- |
| `file-writer.ts` (`handleExistingFile`) | ficheros renderizados desde `.eta`, uno por módulo | sentinel `ignored file` → skip; hash del lockfile divergente → `.origin`; log `[FILE CREATED]`/`[FILE OVERWRITE]`/`[IGNORED FILE]` |
| `code-writer.ts` (`CodeWriter`, ts-morph + JSON) | ficheros **compartidos** que varios módulos acumulan (rutas de BC, navegación, providers de iconos, módulos NestJS, `relations.ts`, traducciones, seeds de permisos) | **ninguno**: escribe con `saveAndTrack()`, sin sentinel, sin lockfile, sin log |

Esa asimetría es deliberada en su origen — un fichero compartido no se puede "reemplazar" con la
salida de una plantilla, hay que **parchearlo** — pero se llevó por delante también las dos
propiedades que sí eran independientes del método de escritura: el **opt-out** del desarrollador y la
**visibilidad** de lo que se ha tocado. El resultado, documentado en el archive de
`static-graphql-documents`: un `--force` sobre 71 módulos resucitó rutas borradas a propósito en dos
ficheros y el equipo se enteró leyendo el `git diff`.

Los otros tres defectos son de plantilla y de guard, y comparten la misma naturaleza: **emitir de
más** (una inyección que nadie usa, un diálogo que nadie abre) o **no fallar cuando toca fallar** (un
nombre de operación duplicado que corrompe los tipos aguas abajo).

Modo de trabajo: **Framework mode**. Todo el cambio vive en `packages/cli/`; no se toca el
consumidor salvo por el barrido de colisiones latentes.

## Goals / Non-Goals

**Goals:**

- Que exista **alguna** forma de decirle al generador "este fichero compartido ya no lo tocas", y que
  sea la que ya existe (`catalyst origin ignore`), no una nueva.
- Que ninguna mutación en sitio sea invisible: log por fichero + recuento en el resumen.
- Que la superficie emitida coincida con la capacidad declarada: sin `Router` muerto, sin diálogo
  inerte.
- Que el generador falle rápido ante un nombre de operación duplicado que él mismo produce.

**Non-Goals:**

- **No** se introduce heurística para adivinar borrados deliberados (ver D2).
- **No** se lleva el mecanismo `.origin` completo a los ficheros compartidos (ver D2).
- **No** se cubren las colisiones de nombre entre módulos distintos ni contra documentos
  hand-written: el generador ve un schema por ejecución, y esa clase de colisión ya la caza
  `graphql-codegen` en build.
- **No** se abordan los follow-ups #1 (additionalApis de forma bespoke) ni #9 (fragment vacío).
- **No** se decide la exposición de tokens en las admin views de `o-auth` (Open question).

## Decisions

### D1 — El opt-out es el sentinel `ignored file`, no un mecanismo nuevo

`catalyst origin ignore` ya escribe un marcador de primera línea consciente de la extensión
(`// ignored file`, `# ignored file`, `<!-- ignored file -->`) y `file-writer.ts` ya lo comprueba por
hash (`FILE_TAGS`). La corrección es **aplicar el check que ya existe** en el segundo motor de
escritura, no inventar un segundo vocabulario.

Implementación: un guard único en `CodeWriter` —el mismo que usa `file-writer.ts`, extraído a un
helper compartido para que no haya dos copias del cálculo de hash— invocado al principio de cada
parcheador (o, mejor, en el punto donde el parcheador abre el fichero: `project.addSourceFileAtPath`
/ `fs.readFileSync`). Un fichero ignorado se salta **antes** de cualquier manipulación ts-morph, de
modo que no se puede escapar una escritura por una rama no cubierta.

Alternativa descartada: una lista de exclusión en `.openspec`/config del proyecto. Añade un tercer
sitio donde mirar y se desincroniza del comando que el desarrollador ya usa. *Declarative before
indirection*: extender el constructo declarativo existente gana a añadir uno nuevo.

Honra `HR-CODEGEN-001`: la regla dice que `.origin` reconcilia; hoy quince métodos escriben fuera de
esa reconciliación. Esto los mete dentro en lugar de crear un carril paralelo.

### D2 — Sin adivinar borrados: el remedio de "esta ruta no debe existir" es declarativo

Se consideró y se **descarta** una tercera vía: que el lockfile registrara las rutas emitidas por
módulo, de modo que una ruta *propia* ausente se interpretara como "borrada a propósito" y no se
re-insertara. Es exacto, pero:

- Introduce estado nuevo en el lockfile (versión, migración, modo degradado si falta).
- No distingue "el usuario la borró" de "el módulo se renombró" ni de "el fichero se recreó desde
  cero", así que el modo de fallo es *silenciosamente no emitir* — peor que el actual, que al menos
  es visible en el diff.
- El caso real que lo motivó (`iam.routes.ts`) tiene ya un remedio declarativo correcto:
  `excludedOperations` en el YAML, que `generateFrontRoutes` honra desde `static-graphql-documents`.

Queda por tanto una matriz de dos entradas, sin tercera: **una operación que no debe existir** →
`excludedOperations` (schema-first); **un fichero compartido que el proyecto ha adoptado por
completo** → `origin ignore` (D1). Cualquier caso intermedio se resuelve en la reconciliación manual
del diff, que a partir de este change es visible (D3).

### D3 — La mutación en sitio se loguea; el no-op no escribe

`generateFrontRoutes` ya tiene el patrón correcto: captura `originalText` antes de manipular y evita
`saveSync()` si nada cambió. Se generaliza a los quince parcheadores (comparación antes/después en
`saveAndTrack`, que es el embudo común) y se le añade el log. Beneficio colateral: deja de alimentar
la pasada de Prettier de `formatSavedFiles()` con ficheros que no ha tocado nadie.

El log va al mismo `logger` que `file-writer.ts`, con una etiqueta propia (`[FILE PATCHED]`), para
que una ejecución `--verbose` cuente la misma historia para los dos motores.

### D4 — El guard de colisión se amplía sin cambiar de sitio

`validateOperationNameCollision` ya se invoca en `front.handler.ts` **antes** de escribir nada y ya
tiene el precedente de fallo duro (`validateGridMultiNotInDialog`). Se amplía la misma función:
construye el conjunto de los diez nombres estándar, deriva el de cada `additionalApi` con
`getClassNameAdditionalApi` (la MISMA función que la plantilla usa para emitirlos — no se
reimplementa la derivación) y aborta con el nombre del ofensor y el remedio.

El ámbito es el schema, no el repositorio: la comprobación cross-módulo exigiría cargar todos los
YAML en cada `generate`, y ya está cubierta aguas abajo por `graphql-codegen` con el `documents` glob
(requisito *"The consumer codegen config validates every document at build"*). El guard existe para
que la salida del generador sea **auto-consistente** antes de llegar a esa validación, no para
sustituirla.

### D5 — El diálogo inerte degrada a listado, no se parchea

Con `create` y `updateById` ambos excluidos, la respuesta correcta no es "emitir el diálogo pero
esconderlo": es que el módulo **es** un listado sin detalle, y ya existe la forma canónica de emitir
eso (modo `view` sin rutas de detalle: `useGraphqlList`). El gate del diálogo pasa de `isDialog` a
`isDialog && (!createExcluded || !updateByIdExcluded)`, y esa misma condición gobierna la elección de
composable y la emisión del `*-form.component.ts`.

Riesgo controlado: `useAggregateShell` se usa en modo diálogo también para el `paginate` del listado
(`this.shell.list.paginate`), así que el cambio de composable toca varias interpolaciones del
template. Por eso el test va primero (ver D6) sobre un fixture con ambas exclusiones.

### D6 — Estrategia de test y runner

Runner: `pnpm --dir packages/cli test` (Vitest; `pnpm --filter` NO alcanza `packages/cli`, que no es
miembro del workspace). Todo el trabajo es TDD salvo lo que sea puramente mecánico:

- **Guards** (D4) y **helper del sentinel** (D1): test unitario directo — el guard es una función
  pura sobre el schema.
- **Parcheadores** (D1/D3): test sobre `CodeWriter` con un fichero temporal — uno con el marcador
  (assert byte-idéntico), uno sin él (assert parcheado + logueado), uno ya reconciliado (assert cero
  escrituras). El test debe fallar por la razón correcta: sin el fix, el fichero marcado SÍ cambia.
- **Plantillas** (D5, `Router`): test de emisión sobre el `.eta` con fixtures de schema
  (`view` + `updateById` excluido; `dialog` + `create`+`updateById` excluidos), aseverando ausencia
  Y presencia (el caso complementario, para que el test no pase por vacuidad).

Los ficheros generados en el consumidor NO se testean: se testea la plantilla (`HR-MODES-001`).

## Risks / Trade-offs

- **El guard nuevo rompe YAMLs con colisión latente** → barrido de `cliter/**` **antes** de publicar
  (task 1.1). Si aparece alguno, se renombra el `additionalApi` en el mismo change; el error debe
  nombrar el remedio para que un consumidor externo pueda arreglarlo sin leer el código.
- **`origin ignore` sobre un fichero de rutas de BC congela ese BC entero**, no solo un módulo — es
  un instrumento grueso. Mitigación: es exactamente la semántica documentada de `ignore` ("el fichero
  entero es custom a partir de ahora") y el `skill catalyst-cli` ya advierte contra usarlo cuando la
  intención es expresable en YAML. El log de D3 hace visible cuándo un fichero se está saltando.
- **Menos código emitido ⇒ `.origin` en apps ya generadas** → el impacto real en este repo es acotado
  (módulos con `updateById` excluido; ninguno con el caso del diálogo inerte). La task de
  verificación lo documenta módulo a módulo.
- **Regresión de log ruidoso**: quince parcheadores logueando en cada `generate` de 71 módulos puede
  ahogar la salida. Mitigación: el log por fichero va bajo `--verbose`; el **recuento** va siempre en
  el resumen final (que es lo que hizo falta en el incidente).

## Open Questions

1. **¿Deben las admin views de `o-auth/access-token` y `o-auth/refresh-token` exponer el token?**
   (follow-up #4 del memo, **decisión de producto — pendiente del usuario, no se decide aquí**).

   Estado verificado hoy: `cliter/o-auth/access-token.aurora.yaml` y `refresh-token.aurora.yaml`
   declaran `token` como `type: text`, así que el fragment generado **lo selecciona**. En
   `refresh-token.graphql.ts` el bloque anidado `accessToken { … }` tiene el `token` recortado a mano
   (comentario `# SECURITY`, divergencia viva que se re-propone en cada regen), pero el `token` de
   primer nivel del propio refresh token **sí viaja** al frontend.

   Las tres salidas posibles y lo que implica cada una:

   - **(a) No exponerlos nunca** → cambiar `type: text` a `type: secret` en ambos YAML. Efecto
     inmediato: `isMaskedReadProperty` los saca del fragment y de las columnas, y el enmascarado pasa
     a ser **server-side** (cualquier cliente del API, no solo el frontend generado) — cierra la
     divergencia manual en origen. Coste: `secret` es un clon de `varchar` (`length ?? 255`), así que
     hay que fijar un `length` suficiente para un JWT y valorar el `ALTER` de columna (hoy `text`).
   - **(b) Exponerlos bajo permiso reforzado** → requiere superficie nueva (permiso dedicado + gating
     en la vista), es un change de consumidor con su propio `/security-review`.
   - **(c) Dejarlo como está** → asumir la divergencia manual indefinidamente y rechazar el `.origin`
     en cada regen.

   Recomendación del autor, para que el usuario la confirme o la rebata: **(a)**, porque es la única
   que elimina el trabajo manual recurrente y la única que protege a clientes distintos del frontend
   generado. Sea cual sea la respuesta, **se materializa en un change de consumidor (Solution mode)
   con su propio `/security-review`**, no en las tasks de este change.

2. **¿`safeCodeWriterRun` debe seguir tragándose los errores?** Hoy un fallo de un parcheador se
   degrada a una línea de log y la generación continúa "verde". No se toca aquí (fuera del alcance
   declarado), pero conviene decidirlo: con el log de D3 en marcha, un fallo silencioso es la única
   pieza que queda invisible.
