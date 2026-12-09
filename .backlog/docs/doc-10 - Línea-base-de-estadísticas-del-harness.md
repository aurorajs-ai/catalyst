---
id: doc-10
title: Línea base de estadísticas del harness
type: other
created_date: '2026-09-19 18:45'
updated_date: '2026-09-19 18:45'
---
Mediciones del tablero, del carril despachado y del flujo SDD, tomadas para comparar su evolución.
Cada medición es una sección con fecha. Una medición nueva se AÑADE debajo de la anterior, con los
mismos comandos (§ Método), y no pisa ninguna.

## Medición del 2026-09-19

Tomada sobre `main` en `fc915cfb0`, 15 días después del primer commit de `.backlog/` (2026-09-04).

### Tablero

| Dato | Valor |
| --- | --- |
| Tareas totales (`tasks` 52 + `completed` 124 + `archive` 8) | 184 |
| `path:sdd` / `path:direct` | 36 (20 %) / 148 (80 %) |
| Tareas `bc:harness` totales | 54 de 184 (29 %) |
| Tareas `bc:harness` cerradas | 52 de 124 (42 %) |
| Tareas `bc:harness` abiertas | 0 de 52 |
| Commits desde el 2026-09-04, sin merges ni `sync board state` | 675: harness 168 (25 %), producto 451 (67 %) |
| Código del despachador (`scripts/backlog/*.ts`, sin tests) | 14.684 líneas en 19 ficheros |
| Tests del despachador | 23.114 líneas (1,6 por línea de código) |
| Texto de normas: Backlog / OpenSpec / `CLAUDE.md` raíz | 1.917 / 2.373 / 410 líneas |

Tareas `bc:harness` creadas por día de septiembre:

| Día | 05 | 07 | 08 | 09 | 10 | 11 | 13 | 14 | 15 | 17 | 18 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Tareas | 1 | 1 | 8 | 13 | 13 | 3 | 7 | 2 | 4 | 1 | 1 |

### Carril despachado

Fuente: el bloque «Registro de ejecución» de cada tarea. Lo tienen 75 de 184 tareas (41 %).

| Dato | Valor |
| --- | --- |
| Headless / supervisadas | 44 (59 %) / 31 (41 %) |
| Headless por carril | 42 `lane:frontier`, 2 `lane:local` |
| Headless con `Done` en el intento 1 | 24 de 44 (55 %) |
| Headless con 0 intervenciones humanas | 23 de 44 (52 %) |
| Intento 1 en `Blocked (needs-guidance)` | 10 |
| Intento 1 con reintento | 5 |
| Intento 1 con fallo (`crash` 2, `unnamed-failure` 2) | 4 |
| Intento 1 en `Blocked (success)` | 1 |
| Supervisadas que rescatan un intento headless muerto | 5 de 31 |
| Headless por área | harness 20, biller 11, cli 5, framework 3, otras 5 |

24 de las 44 tareas headless son trabajo de producto o de framework, no del harness sobre sí mismo.

### SDD / OpenSpec

| Dato | Valor |
| --- | --- |
| Cambios archivados antes / desde el 2026-09-04 | 189 / 23 (26 tras el PR #266 del mismo día) |
| Latencia entre el último trabajo y el archivo | mismo día o el siguiente en 28 de 28 cambios de septiembre |
| Cambios activos | 10 antes del PR #266, 7 después |
| Cambios activos sin tarea y con 0 casillas marcadas | 4, parados desde julio y agosto |
| Propuestas desde el 2026-09-04 que llevan el id de su tarea | 15 de 33 |
| Specs acumuladas en `openspec/specs/` | 158 ficheros, 256.566 palabras (159 tras el PR #266) |
| `openspec validate --specs --strict` | 88 correctas, 71 con fallos (casi todos por `## Purpose` en `TBD`) |
| Texto que se lee por unidad de trabajo: vía directa / vía SDD | ~770 palabras / ~1.100 + ~7.800 |
| Mediana de palabras por tarea: `path:sdd` / `path:direct` | 1.119 / 767 |

Los 4 cambios activos sin tarea: `fix-translation-editing-ux`, `systematize-translated-errors`,
`verify-scaffolded-app-builds` y `add-bpp-supplier-document-flow`.

### Lectura

- El pico de tareas de harness duró tres días (del 8 al 10) y converge: no queda ninguna abierta.
- Una de cada dos tareas despachadas termina sola, desde `Queued` hasta el PR mergeado.
- 10 de los 20 primeros intentos que no cerraron pararon para preguntar: es el diseño, no un fallo.
- El archivo de un cambio va después del merge y se cumple sin ninguna señal en el tablero.
- Entre tareas y SDD hay 2 funciones duplicadas de 11: el motivo del trabajo, y los criterios de
  aceptación frente a los escenarios de la spec. SDD se justifica como productor de specs.

### Señales a vigilar

1. Tareas `bc:harness` creadas por día. Si sube, el harness vuelve a consumirse a sí mismo.
2. Headless con `Done` en el intento 1 (55 %).
3. Supervisadas que rescatan un intento headless muerto (5 de 31). Varias citan un límite agotado.

## Medición del 2026-11-02 — calidad por vía (T-351, línea base)

Tomada sobre `origin/main` el 2026-11-02, antes de la primera tarea del experimento de doc-14. Es el
grupo de control de T-351: la medición final repite el mismo script (§ Método, «Calidad por vía»).

Población: tareas `Done`, `tier:medium` o `tier:complex`, con al menos un PR fusionado desde una rama
`task/T-nn`. 31 tareas Medium o Complex en `Done` no tienen ese PR y quedan fuera. **Solución** = una
etiqueta `bc:` de un bounded context de dominio; el resto es **framework/harness**.

| Grupo | Tareas | Ventana completa | Con ≥1 arreglo posterior | Arreglos / 1.000 líneas | Ciclo (mediana / p75) | Ficheros (mediana) |
| --- | --- | --- | --- | --- | --- | --- |
| Solución, Medium, directa | 87 | 36 | 10 (28 %) | 0,61 | 0,9 / 15,1 d | 18 |
| Solución, Complex, SDD | 47 | 18 | 14 (78 %) | 0,32 | 1,6 / 5,0 d | 89 |
| Framework/harness, Medium, directa | 76 | 61 | 13 (21 %) | 0,63 | 0,3 / 1,1 d | 8 |
| Framework/harness, Complex, SDD | 48 | 23 | 13 (57 %) | 0,81 | 0,7 / 2,0 d | 64 |

Los grupos con menos de 5 tareas (Medium por SDD: 1 de solución, 4 de framework/harness) no se
muestran: no admiten lectura.

Rondas de judgment-day (del «Registro de ejecución»; «desc.» = el campo dice `desconocido`):

| Grupo | 0 | 1 | 2 | 3 | 4+ | desc. |
| --- | --- | --- | --- | --- | --- | --- |
| Solución, Medium, directa | 4 | 22 | 21 | 7 | 1 | 32 |
| Solución, Complex, SDD | 3 | 9 | 10 | 3 | 8 | 14 |
| Framework/harness, Medium, directa | 3 | 15 | 8 | 4 | 0 | 46 |
| Framework/harness, Complex, SDD | 1 | 7 | 12 | 5 | 4 | 19 |

### Lectura

- **Por tarea, SDD parece peor (78 % frente a 28 %), pero es el tamaño.** Una Complex de solución
  toca una mediana de 89 ficheros, cinco veces más que una Medium; tiene más líneas donde un arreglo
  posterior puede caer.
- **Por línea escrita a mano, la Complex de solución por SDD tiene la mitad de arreglos** que la
  Medium directa: 0,32 frente a 0,61 por 1.000 líneas. Es la cifra que el experimento debe batir o
  igualar.
- **En framework/harness no se ve esa ventaja:** 0,81 (Complex, SDD) frente a 0,63 (Medium, directa).
- **Las muestras son pequeñas** (18 y 36 tareas con la ventana completa en solución). Una diferencia
  de 0,3 por 1.000 líneas son unos 15 arreglos en total: orientativa, no concluyente.
- **Hallazgos graves de judgment-day: no medibles.** El «Registro de ejecución» guarda las rondas,
  no la gravedad de los hallazgos. Las tareas del experimento la anotan (doc-14); el histórico no la
  tiene.

## Medición del 2026-12-09 — tareas del experimento (T-351, criterio #2)

Tomada sobre `origin/main` con el método de la línea base (§ Método, «Calidad por vía») y las dos
adaptaciones de § Método, «Tareas del experimento (T-351)». Las 10 tareas tienen la ventana de 28
días cerrada (la última, T-369, cerró el 2026-12-08).

Población: las tareas de solución que siguieron doc-14 hasta T-375: T-353, T-354, T-355, T-358,
T-364, T-365, T-367, T-368, T-369 y T-374. Quedan fuera T-357 (el propietario la devolvió a SDD),
T-366 (Minor de framework) y T-375 (toca `packages/cli`; su propia tarea la excluye). T-391, brazo A
de la comparación A/B, se midió aparte en las notas de T-351.

| Tarea | Tier | BC | PR | Líneas | Arreglos (SHA) | Arreglos / 1.000 líneas | Rondas jd | Graves por ronda | Ciclo |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T-353 | Medium | o-auth | #632 | 206 | 1: `22f5fc192` | 4,85 | 2 | 2 / 0 | 0,44 d |
| T-354 | Complex | business-partner-portal | #633 | 474 | 0 | 0,00 | 2 | 2 / 0 | 0,46 d |
| T-355 | Medium | hub, o-auth | #631 | 348 | 0 | 0,00 | 2 | 2 / 0 | 0,43 d |
| T-358 | Medium | dashboard, sap-integration | #639 | 0 | 0 | n/d | 1 | 0 | 0,12 d |
| T-364 | Medium | business-partner-portal | #645 | 717 | 3: `eb94a0085`, `aad85bfaf`, `ea5b2d91c` | 4,18 | 2 | 1 / 0 | 0,05 d |
| T-365 | Medium | automation | #651 | 294 | 0 | 0,00 | 2 | 0 / 0 | 0,57 d |
| T-367 | Complex | automation, business-partner-portal | #653 | 932 | 2: `3ff1d70fa`, `fe47698d7` | 2,15 | 2 + `/code-review high` | 2 / 1 (+1 de `/code-review high`) | 0,50 d |
| T-368 | Complex | automation | #660 | 1.343 | 0 | 0,00 | 2 | 3 / 0 | 2,54 d |
| T-369 | Complex | business-partner-portal | #674 | 1.184 | 0 | 0,00 | 2 | 2 / 0 | 4,76 d |
| T-374 | Complex | business-partner-portal | #659 | 1.166 | 2: `47424e295`, `aad85bfaf` | 1,72 | 2 | 1 / 0 | 0,57 d |

Las rondas y los graves salen de las notas y de los PR, no del «Registro de ejecución»: el campo
«Rondas de corrección» no coincide con las notas en T-354, T-355, T-364, T-365 y T-367, y dice
`desconocido` en T-368 y T-369. T-358 tiene 0 líneas escritas a mano (migración vacía y ficheros
generados).

| Grupo | Tareas | Con ≥1 arreglo | Líneas | Arreglos | Arreglos / 1.000 líneas | Línea base | Ciclo (mediana) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Solución, Medium, con plan | 5 | 2 (40 %) | 1.565 | 4 | 2,56 | 0,61 (directa) | 0,43 d |
| Solución, Complex, con plan | 5 | 2 (40 %) | 5.099 | 4 | 0,78 | 0,32 (SDD) | 0,57 d |

Los 8 arreglos son 7 commits: `aad85bfaf` cuenta para T-364 y para T-374.

### Lectura

- **El experimento no iguala la línea base en ningún tier.** Medium: 2,56 frente a 0,61. Complex:
  0,78 frente a 0,32.
- **La muestra no concluye.** Son 4 arreglos por grupo; un arreglo mueve la tasa Medium en 0,64 y la
  Complex en 0,20.
- **Tres de los arreglos son discutibles.** `22f5fc192` solo corrige tipos de tests; `ea5b2d91c` y
  `3ff1d70fa` llegaron dentro de la rama de otra tarea del experimento, antes de su merge. Sin ellos:
  1,28 (Medium) y 0,59 (Complex). Siguen por encima de la línea base. Esta exclusión es una lectura,
  no el método.
- **Tres arreglos llegaron en tareas posteriores que ampliaban el mismo flujo** (`eb94a0085`,
  `aad85bfaf`, `47424e295`). SZZ no separa un defecto de un cambio de requisito; la línea base tiene
  el mismo sesgo.
- **La evidencia de los criterios #3 y #4 casi no existe.** Comprobación de cobertura en las 5
  Complex: resultado resumido en T-368, parcial en T-374, sin evidencia en T-354, T-367 y T-369.
  Juez de conformidad que verifica la regla por criterio de dominio: ninguna de las 10 lo dice; T-365,
  T-368 y T-369 citan un veredicto de conformidad sin detalle. Lo medido es la vía con plan sin sus
  dos controles de dominio registrados.
- **Los graves se concentran en la ronda 1:** 15 en las 10 tareas; en las rondas siguientes, 1
  (T-367). La línea base no guarda la gravedad, así que no hay comparación.

## Método

Se ejecuta desde la raíz del checkout principal.

```bash
# Modo de ejecución
grep -rh "^- \*\*Modo:\*\*" .backlog/tasks .backlog/completed .backlog/archive/tasks \
  | cut -c1-60 | sort | uniq -c | sort -rn

# Resultado del intento 1 e intervenciones humanas, solo headless
grep -rh -A4 "^- \*\*Modo:\*\* headless" .backlog/tasks .backlog/completed .backlog/archive/tasks \
  | grep "Resultado del intento 1\|Intervenciones humanas" | cut -c1-70 | sort | uniq -c | sort -rn

# Headless por área
grep -rl "Modo:\*\* headless" .backlog/tasks .backlog/completed .backlog/archive/tasks \
  | xargs -I{} grep -h -m1 -o "bc:[a-z-]*" "{}" | sort | uniq -c | sort -rn

# Commits de harness y de producto
git log --since=2026-09-04 --no-merges --format=%s -- scripts/backlog .claude .backlog/docs CLAUDE.md \
  | grep -vc "sync board state"
git log --since=2026-09-04 --no-merges --format=%s -- backend/src frontend/src packages \
  | grep -vc "sync board state"
```

Límites de las cifras:

- Las etiquetas (`path:`, `tier:`, `bc:`) se leen solo del front matter
  (`sed -n '/^labels:/,/^[a-z_A-Z]*:/p'`). Un `grep` sobre el fichero entero cuenta de más: da 28
  `path:sdd` en `completed` donde el front matter da 25.
- Del «Registro de ejecución» solo son fiables tres campos: Modo, Resultado del intento 1 e
  Intervenciones humanas. «Rondas de corrección», «Fallos de entorno» y «Tiempo de ciclo» salen
  `desconocido`.
- El modo de una tarea supervisada es texto libre con su motivo. Sirve para leer, no para agrupar.

### Calidad por vía (T-351)

Se ejecuta con `python3 <fichero>` desde un checkout cuyo `origin/main` esté actualizado; lee el
tablero del checkout principal (`MAIN`) y los PR con `gh`. Escribe el detalle por tarea en
`baseline.json`, junto al script.

- **Arreglo posterior:** commit `fix…` en `origin/main`, en los 28 días siguientes al último merge de
  la tarea, que modifica o borra al menos una línea cuyo último cambio (`git blame` en el padre del
  arreglo) es un commit de los PR de la tarea (atribución SZZ). Una adición pura no se atribuye.
- **Ventana completa:** el último merge tiene 28 días o más. Solo esas tareas cuentan para los
  arreglos.
- **Líneas:** añadidas + borradas en `.ts/.html/.css/.scss/.eta/.mjs/.js` escritos a mano: sin la
  cabecera `@aurora-catalyst-generated`, sin `backend/src/database/`, sin `.tmp_*` ni la copia de
  plantillas del CLI.
- **Ciclo:** de `created_date` de la tarea al último merge.

```python
"""Baseline for T-351: post-merge fixes (a posteriori), judgment-day rounds, cycle time,
by tier x path, for SOLUTION tasks (bc label = a domain bounded context)."""
import glob, json, os, re, subprocess, statistics, collections, sys
from datetime import datetime, timedelta, timezone

MAIN = '/Users/carlos/Projects/aurora/aurora-catalyst'
WINDOW = timedelta(days=28)
NOW = datetime.now(timezone.utc)
NOISE = re.compile(r'(aurora\.types\.ts$|pnpm-lock\.yaml$|^\.backlog/|business-rules-index\.json$|'
                   r'harness-rules-index\.json$|^docs/business-rules/INDEX\.md$|^packages/cli/src/templates/)')
CODE = re.compile(r'^(?!.*/\.tmp_)(?!backend/src/database/).*\.(ts|html|css|scss|eta|mjs|js)$')
FIX = re.compile(r'^fix(\(|:|!)')

def sh(*a):
    return subprocess.run(a, capture_output=True, text=True, check=True).stdout

# domain bounded contexts = cliter dirs, minus non-solution ones
NON_SOLUTION = {'harness-rules', 'fixture', 'kitchen-sink'}
DOMAIN = {os.path.basename(d.rstrip('/')) for d in glob.glob(f'{MAIN}/cliter/*/')} - NON_SOLUTION

tasks = {}
for f in glob.glob(f'{MAIN}/.backlog/tasks/*.md') + glob.glob(f'{MAIN}/.backlog/archive/tasks/*.md'):
    t = open(f, errors='ignore').read()
    m = re.search(r'^labels:\n((?:\s+- .*\n)+)', t, re.M)
    if not m:
        continue
    labels = re.findall(r"- '?([^'\n]+)'?", m.group(1))
    get = lambda p: [l[len(p):] for l in labels if l.startswith(p)]
    tid = re.search(r'^id: (.*)$', t, re.M).group(1).strip().upper()
    st = re.search(r'^status: (.*)$', t, re.M).group(1).strip()
    cd = re.search(r"^created_date: '?([^'\n]+)'?", t, re.M).group(1)
    rounds = re.search(r'\*\*Rondas de corrección:\*\*\s*(\S+)', t)
    tasks[tid] = dict(tier=(get('tier:') or ['?'])[0], path=(get('path:') or ['?'])[0], bcs=get('bc:'),
                      status=st, created=datetime.fromisoformat(cd.replace(' ', 'T')).replace(tzinfo=timezone.utc)
                      if 'T' not in cd and '+' not in cd and 'Z' not in cd
                      else datetime.fromisoformat(cd.replace('Z', '+00:00')),
                      rounds=rounds.group(1) if rounds else None)

prs = json.loads(sh('env', 'GITHUB_TOKEN=', 'gh', 'pr', 'list', '--state', 'merged', '--limit', '2000',
                    '--json', 'number,headRefName,mergedAt,mergeCommit'))
by_task = collections.defaultdict(list)
for p in prs:
    m = re.match(r'task/(T-[\d.]+)$', p['headRefName'])
    if m and p.get('mergeCommit'):
        by_task[m.group(1).upper()].append(p)

# main history once: fix commits with their files and dates
log = sh('git', 'log', 'origin/main', '--no-merges', '--since=2026-05-01', '--format=@@%H|%cI|%s', '--name-only')
fixes = []
for block in log.split('@@')[1:]:
    head, *files = block.strip().split('\n')
    h, date, subj = head.split('|', 2)
    if FIX.match(subj):
        fixes.append((datetime.fromisoformat(date), h, subj, {f for f in files if f and not NOISE.search(f)}))

CAT = subprocess.Popen(['git', 'cat-file', '--batch'], stdin=subprocess.PIPE, stdout=subprocess.PIPE)

def generated(commit, path):
    """True when the file at `commit` (or its parent, if deleted) carries the CLI-generated header."""
    for ref in (commit, f'{commit}^1'):
        CAT.stdin.write(f'{ref}:{path}\n'.encode()); CAT.stdin.flush()
        header = CAT.stdout.readline().split()
        if len(header) < 3 or header[1] != b'blob':
            continue
        body = CAT.stdout.read(int(header[2])); CAT.stdout.read(1)
        return b'@aurora-catalyst-generated' in body[:600]
    return False

HUNK = re.compile(r'^@@ -(\d+)(?:,(\d+))? ', re.M)

def szz(fix, paths, own):
    """SZZ attribution: the fix modifies or deletes at least one line whose last change (blame at
    the fix's parent) is a commit of the task's own PRs. Pure additions cannot be attributed."""
    for f in paths:
        try:
            diff = sh('git', 'diff', '-U0', f'{fix}^', fix, '--', f)
        except subprocess.CalledProcessError:
            continue
        for a, b in HUNK.findall(diff):
            n = 1 if b == '' else int(b)
            if n == 0:
                continue
            try:
                blame = sh('git', 'blame', '--porcelain', '-L', f'{a},+{n}', f'{fix}^', '--', f)
            except subprocess.CalledProcessError:
                continue
            if any(line.split(' ', 1)[0] in own for line in blame.split('\n') if re.match(r'^[0-9a-f]{40} ', line)):
                return True
    return False

rows = []
for tid, t in tasks.items():
    if t['status'] != 'Done' or t['tier'] not in ('medium', 'complex') or tid not in by_task:
        continue
    kind = 'solution' if any(b in DOMAIN for b in t['bcs']) else 'framework/harness'
    pr_list = sorted(by_task[tid], key=lambda p: p['mergedAt'])
    last = datetime.fromisoformat(pr_list[-1]['mergedAt'].replace('Z', '+00:00'))
    files, own, lines = set(), set(), 0
    for p in pr_list:
        c = p['mergeCommit']['oid']
        for ln in sh('git', 'diff', '--numstat', f'{c}^1', c).split('\n'):
            parts = ln.split('\t')
            if len(parts) == 3 and parts[0].isdigit() and not NOISE.search(parts[2]) \
                    and CODE.search(parts[2]) and not generated(c, parts[2]):
                lines += int(parts[0]) + int(parts[1])
        files |= {f for f in sh('git', 'diff', '--name-only', f'{c}^1', c).split('\n') if f and not NOISE.search(f)}
        own |= set(sh('git', 'rev-list', f'{c}^1..{c}').split())
    later = [x for x in fixes if last < x[0] <= last + WINDOW and x[1] not in own and x[3] & files
             and szz(x[1], x[3] & files, own)]
    rows.append(dict(tid=tid, kind=kind, tier=t['tier'], path=t['path'], prs=len(pr_list),
                     complete=NOW - last >= WINDOW, fixes=len(later), fix_subj=[x[2] for x in later],
                     cycle=(last - t['created']).total_seconds() / 86400, rounds=t['rounds'], nfiles=len(files),
                     lines=lines))

json.dump(rows, open(os.path.join(os.path.dirname(__file__), 'baseline.json'), 'w'), default=str, indent=1)

def summary(sel, label):
    if not sel:
        return
    comp = [r for r in sel if r['complete']]
    withfix = [r for r in comp if r['fixes']]
    rr = collections.Counter((r['rounds'] or 'n/d') if (r['rounds'] or '').isdigit() else 'desconocido' for r in sel)
    cyc = [r['cycle'] for r in sel]
    print(f"{label}: n={len(sel)} | ventana completa={len(comp)} | con >=1 fix posterior={len(withfix)}"
          f" ({100*len(withfix)/max(1,len(comp)):.0f} %) | fixes totales={sum(r['fixes'] for r in comp)}"
          f" | ciclo mediana={statistics.median(cyc):.1f} d p75={statistics.quantiles(cyc, n=4)[2] if len(cyc)>3 else max(cyc):.1f} d"
          f" | ficheros mediana={statistics.median(r['nfiles'] for r in sel):.0f}"
          f" | fix/1000 lineas={1000*sum(r['fixes'] for r in comp)/max(1,sum(r['lines'] for r in comp)):.2f}"
          f" (lineas={sum(r['lines'] for r in comp)})"
          f" | rondas={dict(sorted(rr.items()))}")

for kind in ('solution', 'framework/harness'):
    for tier in ('medium', 'complex'):
        for path in ('direct', 'sdd'):
            summary([r for r in rows if r['kind'] == kind and r['tier'] == tier and r['path'] == path],
                    f'{kind:17} {tier:7} {path:6}')
print('domain BCs:', sorted(DOMAIN))
print('Done med/complex sin PR task/T-nn:', sum(1 for tid, t in tasks.items() if t['status'] == 'Done'
      and t['tier'] in ('medium', 'complex') and tid not in by_task))
```

### Tareas del experimento (T-351)

Mide una lista fija de tareas con el método de «Calidad por vía», con dos cambios:

- **Población:** el diccionario `TASKS` (tarea → PR); no se deduce de las etiquetas.
- **Renombrado `cliter/` → `blueprint/`** (commit `336773bdb`, T-426): cada fichero de un PR se busca
  con los dos nombres de carpeta, y `git blame` ignora ese commit (`--ignore-rev`). El commit es
  `refactor` y no cuenta como arreglo.

Se ejecuta desde el checkout principal tras `git fetch origin`. Lee `prs.json` junto al script
(`GITHUB_TOKEN= gh pr list --state all --limit 3000 --json
number,headRefName,state,mergedAt,mergeCommit,createdAt,title > prs.json`) y escribe `result.json`.

```python
"""T-351 experiment measurement. Same method as doc-10 'Calidad por vía (T-351)' (SZZ attribution,
28-day window, hand-written lines), restricted to an explicit task list and with the T-426 rename
(cliter/ -> blueprint/, commit 336773bdb) handled. Run from the main checkout after `git fetch origin`.
Input: prs.json = `GITHUB_TOKEN= gh pr list --state all --limit 3000 --json number,headRefName,state,mergedAt,mergeCommit,createdAt,title`."""
import glob, json, os, re, subprocess, collections
from datetime import datetime, timedelta, timezone

MAIN = '/Users/carlos/Projects/aurora/catalyst'
OUT = os.path.dirname(os.path.abspath(__file__))
os.chdir(MAIN)
WINDOW = timedelta(days=28)
NOW = datetime.now(timezone.utc)
RENAME = '336773bdb'  # refactor: cliter/ -> blueprint/ (ignored in blame, not a fix)
NOISE = re.compile(r'(aurora\.types\.ts$|pnpm-lock\.yaml$|^\.backlog/|business-rules-index\.json$|'
                   r'harness-rules-index\.json$|^docs/business-rules/INDEX\.md$|^packages/cli/src/templates/)')
CODE = re.compile(r'^(?!.*/\.tmp_)(?!backend/src/database/).*\.(ts|html|css|scss|eta|mjs|js)$')
FIX = re.compile(r'^fix(\(|:|!)')
TASKS = {'T-353': 632, 'T-354': 633, 'T-355': 631, 'T-358': 639, 'T-364': 645, 'T-365': 651,
         'T-367': 653, 'T-368': 660, 'T-369': 674, 'T-374': 659, 'T-375': 661}  # T-375 reported apart

def sh(*a):
    return subprocess.run(a, capture_output=True, text=True, check=True).stdout

def both(p):  # path in both naming eras
    return {p, re.sub(r'^cliter/', 'blueprint/', p), re.sub(r'^blueprint/', 'cliter/', p)}

prs = {p['number']: p for p in json.load(open(os.path.join(OUT, 'prs.json')))}

def meta(tid):
    f = glob.glob(f'{MAIN}/.backlog/tasks/{tid.lower()} - *.md') + glob.glob(f'{MAIN}/.backlog/completed/{tid.lower()} - *.md')
    t = open(f[0], errors='ignore').read()
    labels = re.findall(r"- '?([^'\n]+)'?", re.search(r'^labels:\n((?:\s+- .*\n)+)', t, re.M).group(1))
    cd = re.search(r"^created_date: '?([^'\n]+)'?", t, re.M).group(1)
    created = datetime.fromisoformat(cd.replace('Z', '+00:00').replace(' ', 'T'))
    if created.tzinfo is None: created = created.replace(tzinfo=timezone.utc)
    r = re.search(r'\*\*Rondas de corrección:\*\*\s*(\S+)', t)
    return dict(tier=[l[5:] for l in labels if l.startswith('tier:')][0], bcs=[l[3:] for l in labels if l.startswith('bc:')],
                created=created, rounds=r.group(1) if r else None)

log = sh('git', 'log', 'origin/main', '--no-merges', '--since=2026-05-01', '--format=@@%H|%cI|%s', '--name-only')
allfix = []
for block in log.split('@@')[1:]:
    head, *files = block.strip().split('\n')
    h, date, subj = head.split('|', 2)
    if FIX.match(subj):
        allfix.append((datetime.fromisoformat(date), h, subj, {f for f in files if f and not NOISE.search(f)}))

CAT = subprocess.Popen(['git', 'cat-file', '--batch'], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
def generated(commit, path):
    for ref in (commit, f'{commit}^1'):
        CAT.stdin.write(f'{ref}:{path}\n'.encode()); CAT.stdin.flush()
        header = CAT.stdout.readline().split()
        if len(header) < 3 or header[1] != b'blob':
            continue
        body = CAT.stdout.read(int(header[2])); CAT.stdout.read(1)
        return b'@aurora-catalyst-generated' in body[:600]
    return False

HUNK = re.compile(r'^@@ -(\d+)(?:,(\d+))? ', re.M)
def szz(fix, paths, own):
    for f in paths:
        try: diff = sh('git', 'diff', '-U0', f'{fix}^', fix, '--', f)
        except subprocess.CalledProcessError: continue
        for a, b in HUNK.findall(diff):
            n = 1 if b == '' else int(b)
            if n == 0: continue
            try: blame = sh('git', 'blame', '--porcelain', '--ignore-rev', RENAME, '-L', f'{a},+{n}', f'{fix}^', '--', f)
            except subprocess.CalledProcessError: continue
            if any(l.split(' ', 1)[0] in own for l in blame.split('\n') if re.match(r'^[0-9a-f]{40} ', l)):
                return True
    return False

rows = []
for tid, prn in TASKS.items():
    m = meta(tid); p = prs[prn]
    c = p['mergeCommit']['oid']; last = datetime.fromisoformat(p['mergedAt'].replace('Z', '+00:00'))
    lines, files = 0, set()
    for ln in sh('git', 'diff', '--numstat', f'{c}^1', c).split('\n'):
        a = ln.split('\t')
        if len(a) == 3 and a[0].isdigit() and not NOISE.search(a[2]) and CODE.search(a[2]) and not generated(c, a[2]):
            lines += int(a[0]) + int(a[1])
    allf = {f for f in sh('git', 'diff', '--name-only', f'{c}^1', c).split('\n') if f and not NOISE.search(f)}
    for f in allf: files |= both(f)
    own = set(sh('git', 'rev-list', f'{c}^1..{c}').split())
    cand = [x for x in allfix if last < x[0] <= last + WINDOW and x[1] not in own and x[3] & files]
    attrib = [x for x in cand if szz(x[1], sorted(x[3] & files), own)]
    rows.append(dict(tid=tid, tier=m['tier'], bcs=m['bcs'], pr=prn, merged=p['mergedAt'], merge_commit=c,
        closes=(last + WINDOW).isoformat(), complete=NOW - last >= WINDOW, lines=lines, nfiles=len(allf),
        fixes_szz=[[x[1][:9], x[0].date().isoformat(), x[2]] for x in attrib],
        fixes_same_files=[[x[1][:9], x[0].date().isoformat(), x[2]] for x in cand],
        cycle_days=(last - m['created']).total_seconds() / 86400, pr_open_to_merge_h=(last - datetime.fromisoformat(p['createdAt'].replace('Z', '+00:00'))).total_seconds()/3600,
        rounds_registry=m['rounds']))
json.dump(rows, open(os.path.join(OUT, 'result.json'), 'w'), default=str, indent=1)
print('NOW', NOW.isoformat())
for r in rows:
    print(r['tid'], r['tier'], r['pr'], r['merged'][:10], 'complete' if r['complete'] else 'PARTIAL(closes %s)' % r['closes'][:16],
          'lines', r['lines'], 'files', r['nfiles'], 'szz', len(r['fixes_szz']), 'samefiles', len(r['fixes_same_files']),
          'cycle %.2fd' % r['cycle_days'], 'rounds', r['rounds_registry'])
```
