## Context

`aurora-catalyst-cli` (`@aurorajs.dev/catalyst-cli@1.1.0`, oclif, ESM, 2.153 tests en mocha) publica
un paquete cuyo `dist/` contiene las plantillas con las que scaffoldea proyectos. La cadena real,
verificada:

```
build     shx rm -rf dist && tsc -b && shx cp -r src/templates dist/   ← el cp mete las plantillas
prepack   oclif manifest && oclif readme --multi                        ← NO construye
files     ["./bin", "./dist", "./oclif.manifest.json"]                  ← se publica dist/
runtime   template-engine.ts resuelve dist/templates/codegen            ← lee de dist, no de src
```

`src/templates/` son **dos cosas distintas**, y confundirlas lleva a decisiones equivocadas:

| Directorio | Tamaño | Ficheros | Naturaleza |
| --- | --- | --- | --- |
| `codegen/` | 944 KB | 146 | Plantillas `.eta` **escritas a mano**: código fuente del CLI. Regeneran en cada `catalyst generate` |
| `backend/` `frontend/` `monorepo/` | 12,2 MB | 2.327 | **Espejo generado por el packager** de este monorepo. Scaffold init-only, copiado una vez en `catalyst new` |

El espejo `monorepo/` contiene copias de `.claude/`, `openspec/`, `CLAUDE.md`, `blueprint/`, `scripts/`
de la raíz. Consolidar implica, por tanto, que el repo contenga una copia filtrada de sí mismo. No es
un ciclo roto —es un artefacto generado, como un `dist/`— pero es la razón de que la decisión D1 no
sea aplazable.

## Goals / Non-Goals

**Goals:**
- Que el packager deje de escribir a través de una frontera de repos.
- Que un cambio de convención en `backend/`/`frontend/` y el cambio en la plantilla `.eta` que la
  emite quepan en un solo PR revisable.
- Que la deriva del espejo no pueda volver a pasar desapercibida dos semanas.
- Que ninguna vía de publicación pueda publicar un `dist/` sin construir.

**Non-Goals:**
- Resolver un problema de dependencias duplicadas: **no existe**, el CLI no es dependencia de nadie
  aquí. Si el único argumento fuera "tenerlo todo junto", este change no se haría.
- Migrar el espejo a generación-en-build (opción B del explore). Ver D1: se descarta AHORA,
  conscientemente y de forma reversible.
- Unificar el modelo de publicación de los tres paquetes publicables hacia CI. Ver D3.
- Tocar el contenido de las plantillas `.eta` ni el comportamiento del codegen.

## Decisions

### D1 — El espejo sigue commiteado, con check de deriva en CI (no generado en build)

Las dos vías evaluadas en el explore resuelven la deriva por mecanismos opuestos: commitear + vigilar,
o generar en build (imposible que esté stale). Se elige **commitear + vigilar**.

Razón decisiva, aportada por el usuario durante el explore: generar en build **acopla la publicación
del CLI al estado del árbol de trabajo**. Si hace falta publicar el CLI por una corrección menor
mientras `backend/` está a mitad de un desarrollo que rompe el monorepo, con generación-en-build no
se puede publicar sin que ese estado a medias entre en el paquete; obligaría a una disciplina de
ramas estricta como precondición operativa. Con el espejo commiteado, "publicar el CLI" y "el estado
de `main`" siguen siendo dos decisiones independientes.

Contraargumento sopesado y descartado: el ruido de diff. Se creyó inicialmente que un cambio pequeño
en `backend/` arrastraría cientos de ficheros de espejo; es falso salvo la **primera** regeneración
(que sí será grande, por la deriva acumulada desde el 14-jul). En régimen estacionario el espejo es
proporcional al cambio.

El check de deriva se modela sobre `schema-drift-check.yml`, que ya implementa exactamente este
patrón para los esquemas: ejecutar el generador y fallar si el árbol difiere. No se inventa mecanismo.

**Reversibilidad**: pasar a la opción B más adelante es gitignorar tres directorios y anteponer el
packager al `build`. Se deja anotado explícitamente porque se decidió con esa condición.

### D2 — El build cuelga de `prepack` (corrige un bug latente ya existente)

`scripts/deployments/publish.sh` (la vía `make publish`) hace bump → commit → tag → `pnpm publish`
**sin construir en ningún momento**, y `prepack` solo genera manifiesto y README. Hoy eso ya permite
publicar un `dist/` viejo sin enterarse; solo se salva porque las plantillas están commiteadas y
basta reconstruir.

`prepack` lo ejecutan npm y pnpm en **cualquier** `pack`/`publish`, así que mover el build ahí cierra
todas las vías a la vez. Esta decisión es independiente de D1 y se aplicaría igual con la opción B
(donde además sería crítica: sin build, `dist/templates/` saldría sin el espejo y el CLI publicado no
podría scaffoldear nada).

### D3 — El CLI adopta `release-helpers.ts`; se retiran el Makefile y los workflows de release

El CLI tiene hoy **dos** vías de publicación: manual (`make publish` → `publish.sh`) y CI
(`onPushToMain.yml` crea Release automática si la versión cambió → `onRelease.yml` construye y publica
con `JS-DevTools/npm-publish`). El monorepo ya tiene una tercera: `scripts/release-helpers.ts`,
compartida por `core-back` y `core-front` desde la fase 2.

Se elige **adoptar `release-helpers.ts`** (un `release-cli.ts` como tercer entry point fino) por:

- Tres paquetes publicables con tres mecanismos distintos en un repo es peor que con uno.
- `publish.sh` taggea `v$VERSION`, que es el namespace de la línea del PRODUCTO
  (`bump-version.ts`). Es el mismo choque que ya se corrigió para `core-back` en la fase 1;
  `tagNameFor()` de `release-helpers` lo resuelve sin código nuevo.
- Mover `onPushToMain.yml`/`onRelease.yml` al monorepo exige reescribirlos con filtros de ruta
  (hoy disparan con cualquier push a `main` y leen el `package.json` de la raíz del repo) — más
  trabajo que adoptar el script que ya existe y ya está testeado.
- `assertPublishablePackage` y `assertCleanWorkingTree` ya cubren las dos guardas que este flujo
  necesita.

**Coste honesto y explícito**: se pierde la publicación automática por CI y se vuelve a un humano
ejecutando `pnpm release:cli` con OTP. El enfoque de CI del propio CLI (publicar con token, sin
prompt interactivo) es **discutiblemente mejor ingeniería que el patrón local de los otros dos**, y
la dirección correcta a largo plazo sería generalizarlo a los tres paquetes — no degradar el CLI para
igualarlo. Eso es un change propio; aquí se prioriza no dejar tres mecanismos vivos.

### D4 — Un solo planning home: el `openspec/` del CLI se fusiona

0 changes activos, 59 archivados, 13 specs. **Corrección post-explore**: la afirmación original de
esta decisión ("cero colisiones de nombre con las 161 specs de la raíz, verificado con `comm -12`")
era cierta pero más estrecha de lo que sonaba — el `comm -12` de la exploración solo comparó las 13
**specs** contra las 161 de la raíz (0 colisiones, confirmado de nuevo durante el apply). Nunca se
comparó el nombre de los 59 **changes archivados** contra los de la raíz. Al hacerlo durante el
apply del grupo 8 apareció **una** colisión: `2026-06-15-canonicalize-validation-message-pipe`
existía en ambos árboles — no como duplicado, sino como un PAR de changes companion cross-repo (la
raíz cubre el rename de los pipes reales en `frontend/src/@aurora/pipes/`; el CLI cubre el rename de
su propio scaffold + dos templates `.eta`; cada uno referencia al otro como "el espejo"/"el lado
CLI"). Sobrescribir uno con el otro habría destruido la mitad de un registro histórico legítimo. Se
resolvió renombrando **ambas mitades simétricamente**, con el sufijo que cada proposal ya usaba para
describirse a sí misma: `…-canonicalize-validation-message-pipe-frontend` (raíz) y
`…-canonicalize-validation-message-pipe-cli` (CLI, movido a la raíz). Verificado que nada en el
repo apuntaba a ninguna de las dos rutas originales, así que el renombrado no dejó punteros rotos.
La fusión sigue siendo una copia sin reconciliación de contenido — el único ajuste fue de nombre de
carpeta, no de contenido. Mantener dos `openspec/` anidados obligaría a decidir en cada change
futuro cuál es el planning home, sin ganar nada.

### D5 — No se añade `prepare`

`core-back` y `core-front` declaran `"prepare": "pnpm run build"`, y eso hace que su build corra en
**cada** `pnpm install` del monorepo — deuda conocida y aceptada en las fases 1 y 2. El CLI **no tiene
`prepare` hoy**, así que no sufre ese problema. Se documenta como decisión explícita para que nadie lo
añada después "por consistencia" con sus dos paquetes hermanos.

### D6 — Limpieza mecánica y asunciones de repo externo

Se elimina: `.claude/` (mismo criterio que fases 1 y 2 — 8 skills, 4 `openspec-*` duplicadas por
nombre con las de la raíz, y un `settings.json` con hook `SessionStart` y permisos sin auditar),
`Makefile`, `.mcp.json` (declara servidores Angular/Spartan sin sentido para este paquete). Se deja
de trackear `tsconfig.tsbuildinfo`. Se verifica que el `packageManager` del paquete (`pnpm@11.15.1`,
distinto del `11.14.0` de la raíz) no rompa el install — en la fase 1 un `packageManager` fijado en
un subpaquete lo rompió; aquí el campo se retira directamente (ver D8: el CLI ya no comparte install
con la raíz, así que no hay número que mantener sincronizado).

`pnpm-workspace.yaml`/`pnpm-lock.yaml` propios del paquete se eliminaron en un primer intento de esta
fase (el CLI iba a ser miembro pleno del workspace) y se **restauraron** al pivotar en D8: el paquete
necesita su propia instalación aislada, así que ambos ficheros vuelven a existir bajo
`packages/cli/`, con el mismo `allowBuilds` (`unrs-resolver`, `yarn`) que ya llevaba el repo standalone.

Aparte de mover ficheros, hay que **reescribir la asunción de repo externo** en las 340+ referencias
detectadas: la skill `catalyst-cli` declara *"CLI source of truth: `aurora-catalyst-cli/`"*,
`catalyst-langs` dice *"that's `aurora-catalyst-cli`'s job"*, y `CLAUDE.md` instruye en modo Solución
**no proponer cambios al CLI** por ser externo — esa regla pierde su fundamento cuando el CLI vive
aquí, y hay que decidir qué la sustituye (probablemente: el modo Solución sigue sin tocar el
generador, pero por separación de responsabilidades, no por estar en otro repo).

### D7 — Estrategia de test y runners

mocha entra como tercer runner, junto a jest (`backend`/`frontend`/`core-*`) y `node --test`
(`scripts/`, `.claude/hooks/`). No se unifica: cada suite se queda con el runner con el que está
escrita. Runners por área de este change:

| Qué se toca | Comando |
| --- | --- |
| Destinos del packager | `pnpm test:packager` |
| Entry point de release | `pnpm test:release-helpers` |
| Suite propia del CLI | `pnpm cli:test` (mocha, ~32 s) — NO `pnpm --filter`, ver D8 |
| Determinismo del check de deriva | test nuevo, `node --test` (patrón de `scripts/**`) |

El check de deriva depende de que el packager sea **determinista** (misma entrada → misma salida byte
a byte). No está verificado: si emite timestamps u ordenaciones inestables, el check fallaría en
falso. Es la primera cosa a comprobar, antes de construir el workflow encima.

### D8 — `packages/cli` queda FUERA del workspace pnpm de instalación (pivote durante el apply)

Traer el CLI como miembro pleno del workspace pnpm (`packages/*` en `pnpm-workspace.yaml`) bifurcó el
grafo de peers compartido: sus dependencias (`oclif` → `debug` → `supports-color`) forzaron una
segunda resolución de peer-hash que **backend**/**core-back** ya no compartían, y eso midió, de
verdad, **4 duplicaciones reales de runtime** en `core-back` (`@nestjs/cache-manager`,
`@nestjs/graphql`, `@nestjs/swagger`, `@nestjs/testing`) — exactamente la clase de fallo que las
fases 1 y 2 existieron para eliminar (identidades de clase distintas → DI de NestJS rota,
`instanceof` roto). En `main` la suite `check-peer-singleton` da 32/32; con el CLI como miembro
pleno, 27/32.

**Explorado y descartado**: una cuarta clasificación `TYPE-ONLY` en la guarda (peer que ambos lados
resuelven a ficheros distintos, pero que el `dist` construido nunca referencia en runtime). Cerraba
el caso de `@nestjs-modules/mailer` (solo se usa en posición de tipo) pero dejaba las 4
duplicaciones reales sin resolver — dos tests quedaron marcados `{ todo: true }` para no ocultarlas,
lo que habría dejado CI en VERDE sobre una violación real. Es tratar el síntoma (reclasificar cuándo
falla la guarda), no la causa (por qué el peer se bifurca).

**Decisión, medida experimentalmente**: sacar `packages/cli` del array `packages:` de
`pnpm-workspace.yaml` de la raíz. El paquete sigue viviendo en el repo — eso es lo que compra la
atomicidad convención↔`.eta` que es la razón de ser de esta fase — pero con una instalación propia y
aislada (su propio `pnpm-workspace.yaml` sin `packages:`, que hace de raíz de un workspace de un solo
paquete, y su propio `pnpm-lock.yaml`). Con `packages/cli` excluido:

- Las 4 duplicaciones desaparecen (`0` en vez de `4`).
- `@nestjs-modules/mailer` vuelve a medir `SHARED`, no `TYPE-ONLY` — no hace falta la cuarta clase
  porque no hay bifurcación que clasificar. `TYPE-ONLY` se revierte por completo de
  `check-peer-singleton.ts` y sus tests.
- `pnpm test:peer-singleton` vuelve a 15 SHARED · 0 DUPLICATED · 5 NOT-RESOLVABLE para `core-back`,
  idéntico a la medición de la fase 1.

**Coste aceptado**: `pnpm --filter @aurorajs.dev/catalyst-cli ...` ya no alcanza al paquete
("No projects matched the filters") porque no es miembro del workspace. Se sustituye por:
`pnpm --dir packages/cli <script>` (los scripts de conveniencia `cli:build`/`cli:test` de la raíz lo
envuelven), `releasePackage()` invocando `build`/`test` directamente con `cwd: packageDir` en vez de
`--filter` (funciona igual para `core-back`/`core-front`, que siguen siendo miembros del workspace),
y un paso de instalación propio (`pnpm --dir packages/cli install --frozen-lockfile`) en el workflow
de CI del CLI.

**Por qué esto no reabre el motivo de las fases 1 y 2**: aquéllas exigían una sola copia física
porque el paquete es una DEPENDENCIA en tiempo de ejecución de `backend`/`frontend` — dos copias son
dos clases. El CLI no es dependencia de nadie en este workspace (proposal.md, "Non-Goals" — nada lo
`require()`); lo ejecuta una persona. Aislar su instalación no renuncia a ninguna propiedad que esta
fase necesite, y preserva la que las otras dos SÍ necesitan.

### D9 — El espejo del backend emite imports rotos (limitación conocida, NO corregida)

Confirmado por revisión adversarial (`judgment-day`, 9.3), fuera de alcance por decisión explícita
del usuario: `packages/cli/src/templates/backend/application/src/app.module.ts` importa 6 módulos
`@api/*` ausentes de una app scaffoldeada (`business-partner-portal`, `common`, `gap-finder`,
`production-planning`, `reporting`, `storage-account`) y `src/@bridges/bridges.module.ts` importa 5
rutas `@bridges/*` igualmente ausentes (`iam/account`, `iam/custom-field`, `iam/tenant`,
`production-planning/operator-account/ports`, `tools/custom-field-entity`). Ninguno de los dos
ficheros compilaría en una app scaffoldeada tal cual está hoy.

**Causa**: `cleanAppModule()`/`cleanBridgesModule()` (`scripts/packager/backend/application.mjs`)
enumeran los BC a eliminar por NOMBRE, a mano, y esa lista no se actualizó desde antes del
2026-07-14 — cada BC añadido después sobrevive en el espejo intacto.

**Es la misma clase de defecto que el frontend YA corrigió** en el grupo 1 de este mismo change: sus
clean-steps se apoyan en la señal estructural `apps/` de los imports (`removeAppsImports`/
`removeAppsReferencingElements`), no en una lista de nombres, así que un BC nuevo se excluye solo. El
backend nunca adoptó el equivalente — no hay una señal tan limpia como el path literal `apps/` para
distinguir "esto es un `@api`/`@bridges` de un BC" de "esto es del framework", y diseñarla (más
verificarla generando y construyendo una app real) es el trabajo que se pospone aquí.

**Por qué es silencioso en el backend y no en el frontend**: el frontend lleva una guarda de
regresión explícita al final de su pipeline (`FORBIDDEN_SUBSTRING = 'apps'` sobre
`WIRING_FILES_TO_CHECK`) que hace `throw` si sobrevive una referencia a `apps/` — por eso ESE bug
abortaba el packager en cada ejecución (Context / tarea 1.1) en vez de colarse en silencio. El
backend no tiene guarda equivalente en `scripts/packager/backend/application.mjs`.

**Decisión**: no corregirlo en esta sesión. Un fix de packager sin validar de verdad (`catalyst new`
+ `pnpm install` + build de la app resultante) arriesga cambiar una clase de fallo silencioso por
otra. Queda como change futuro, con esa validación como condición de salida — ver el aviso en la
cabecera de `scripts/release-cli.ts`: no publicar el CLI hasta entonces.

## Risks / Trade-offs

- ~~**El packager podría no ser determinista**~~ → **RESUELTO durante el apply**. Al verificarlo
  apareció algo peor: el packager estaba roto y abortaba en toda ejecución (ver `proposal.md`).
  Corregido en un PR aparte contra `main`; el determinismo quedó verificado después, con dos
  ejecuciones limpias produciendo árboles byte-idénticos. El check de deriva de D1 es viable.
- **La primera regeneración será enorme** (deriva acumulada desde el 14-jul, más las dos
  consolidaciones). Mitigación: hacerla en su propio commit, aislada, para que el resto del change sea
  revisable.
- **Adoptar `release-helpers.ts` pierde la publicación automática** (D3). Mitigación: documentado como
  regresión consciente; el camino de vuelta (generalizar el enfoque CI a los tres paquetes) queda
  anotado como mejora futura.
- **+20 MB trackeados y un tercer runner** — coste asumido, sin mitigación: es el precio de la
  atomicidad que justifica el change.
- **Publicar desde `main` con el backend a medias** sigue siendo posible con D1 (el espejo commiteado
  es un snapshot coherente del commit, no del árbol sucio), que es justamente lo que D1 preserva.

## Migration Plan

1. `git subtree add --prefix=packages/cli <ruta> main` (sin `--squash`); verificar alcanzabilidad de
   la historia con `git merge-base --is-ancestor`.
2. Limpieza de D6 + comprobación del `packageManager`.
3. Verificar determinismo del packager (dos ejecuciones, diff vacío).
4. Repuntar los 13 destinos del packager y regenerar el espejo **en un commit aislado**.
5. `prepack` (D2) + `release-cli.ts` sobre `release-helpers.ts` (D3); retirar Makefile, `publish.sh` y
   los workflows de release del CLI.
6. Fusionar `openspec/` (D4).
7. Workflow de tests del CLI + workflow de check de deriva.
8. Reescribir skills y `CLAUDE.md` (D6).
9. Verificación: suite del CLI, `test:packager`, `test:release-helpers`, y que `backend`/`frontend`
   siguen intactos.

## Open Questions

- Ninguna bloqueante. La generalización del modelo de publicación por CI a los tres paquetes (D3) y
  el paso a espejo generado (D1, opción B) quedan anotados como changes futuros independientes.
