---
id: T-99
title: Generar y descargar el PDF de la factura con la maqueta de Bip&Drive
status: Done
assignee: []
created_date: '2026-09-15 21:42'
<<<<<<< HEAD
updated_date: '2026-09-16 09:59'
=======
updated_date: '2026-09-16 07:59'
>>>>>>> c62941b2a (chore(backlog): sync board state (T-99 -> Done))
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:biller'
milestone: m-9
dependencies:
  - T-98
documentation:
  - .backlog/docs/beep-and-drive/PRD_Facturador_BipDrive_PoC.md
  - .backlog/docs/beep-and-drive/factura_ejemplo.pdf
priority: medium
type: feature
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la factura no se puede entregar al cliente. No existe ninguna capacidad de render PDF en el repositorio y el panel no ofrece descarga, ni desde el listado ni desde el detalle.

Evidencia: `biller-pdf-worker.ts:15-19` es un no-op declarado por su propio comentario; ningún package.json declara dependencia de render (pdf, puppeteer, pdfkit); `storage-account` no está conectado al BC biller. La maqueta está especificada campo a campo en el PRD, sección 4b (líneas 259-353), y la muestra real es `.backlog/docs/beep-and-drive/factura_ejemplo.pdf`.

Hecho cuando: desde el listado y desde el detalle de una factura se descarga un PDF que reproduce la maqueta de Bip&Drive.

Decidido con el usuario el 2026-09-15: render bajo demanda, sin almacenar. La etapa `pdf` del ciclo sigue siendo no-op y el esquema de invoice no gana campo alguno.

No despachable: instalar la dependencia de render toca package.json y pnpm-lock.yaml, que están en la lista dura del despachador. Se trabaja en sesión interactiva.

Artefacto arquitectónico: la capacidad de render es una categoría nueva. Se presenta y se consiente en /opsx:explore; el ejecutor nunca la crea por iniciativa propia.

Test command: pnpm --filter aurora-back test

Files to touch:
- backend/src/@app/biller/invoice/
- backend/src/@api/biller/invoice/
- frontend/src/app/domains/admin/apps/biller/invoice/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Desde el listado de facturas, una acción por fila descarga el PDF de esa factura
- [x] #2 Desde el detalle de una factura, una acción descarga ese mismo PDF
- [x] #3 El PDF reproduce la página 1 del PRD 4b.2: datos del cliente con IBAN enmascarado, información de la factura, resumen, totales, y cabecera y pie legales en todas las páginas
- [x] #4 El PDF reproduce el detalle del PRD 4b.3: una sección por dispositivo con sus tránsitos y servicios, y la variante de cliente solo-app sin PAN
- [x] #5 Se cumplen los cuadres del PRD 4b.5: la suma de las líneas del resumen es el total antes de impuestos, y el IVA es el 21 por ciento de ese total
- [x] #6 El render es bajo demanda: la etapa pdf del ciclo sigue sin generar ficheros y el esquema de invoice no gana ningún campo
- [x] #7 Un test cubre el cuadre aritmético del resumen sobre una factura de varias líneas y varios dispositivos
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Intento despachado detenido como needs-guidance sin tocar codigo. Tres bloqueos verificados en el slot. Uno: la propia tarea se declara no despachable porque instalar la dependencia de render toca package.json y pnpm-lock.yaml. Confirmado en scripts/backlog/guards.ts linea 109: ambos estan en la lista dura del despachador y el close falla con scope-check-failed. El addendum del worker ademas prohibe ejecutar cualquier comando de instalacion. Dos: no existe ninguna capacidad de render en el repositorio. Una busqueda de pdfkit, puppeteer, playwright, pdfmake, jspdf, react-pdf, html-pdf y pdf-lib sobre todos los package.json devuelve cero coincidencias, asi que la dependencia hay que anadirla si o si. Tres: la etiqueta path:sdd exige opsx propose y opsx apply, pero el CLI openspec no esta en el PATH de esta sesion y ningun cambio activo bajo openspec/changes cubre el PDF de factura. Los dos activos son add-bpp-supplier-document-flow y add-sap-onprem-basic-auth-connection. A esto se suma la puerta de artefacto arquitectonico: la propia tarea reserva la creacion de la capacidad de render al consentimiento humano en opsx explore, y en ejecucion despachada no hay humano. Ningun criterio de aceptacion se marca. Recomendacion: trabajar T-99 en sesion interactiva tal y como su descripcion ya indica, o retirarla de la cola del despachador.

Sesion interactiva 2026-09-16. Explore cerrado con siete decisiones fijadas y consentimiento explicito del usuario en la puerta de artefacto arquitectonico. Propose completado: cambio render-invoice-pdf-on-demand con proposal, dos specs delta, design y tasks. Validado por el CLI. Modo de desarrollo corregido a Solution: el fichero decia Framework y los artefactos asumian Solution. Puerta 10.3 decidida como judgment-day sin code-review high, por coste medido en T-82. Worktree en .claude/worktrees/task+T-99, rama task/T-99 sobre origin/main. Sin codigo escrito todavia.

## Registro de ejecución

<<<<<<< HEAD
- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #231
=======
- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Blocked (needs-guidance)
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-99/intento-1
>>>>>>> c62941b2a (chore(backlog): sync board state (T-99 -> Done))
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-15 23:29
---
needs-guidance
## status: needs-guidance

No escribí código. La tarea no se puede ejecutar en este carril, y lo verifiqué antes de decidirlo.

### Tres bloqueos

**1. La tarea se declara no despachable, y es cierto.**
Su descripción lo dice. Lo confirmé en `scripts/backlog/guards.ts:109`: `package.json` y `pnpm-lock.yaml` están en la lista dura del despachador. El close fallaría con `scope-check-failed`. El addendum del worker también me prohíbe ejecutar cualquier comando de instalación.

**2. No existe ninguna capacidad de render en el repositorio.**
Busqué `pdfkit`, `puppeteer`, `playwright`, `pdfmake`, `jspdf`, `@react-pdf`, `html-pdf` y `pdf-lib` en todos los `package.json`. Cero coincidencias. Por tanto la dependencia hay que añadirla, y eso toca los dos ficheros bloqueados. No hay camino alternativo.

**3. `path:sdd` no se puede cumplir aquí.**
El CLI `openspec` no está en el PATH de esta sesión. Tampoco existe un cambio previo que reutilizar: los únicos activos son `add-bpp-supplier-document-flow` y `add-sap-onprem-basic-auth-connection`.

### La puerta de artefacto

La propia tarea reserva la creación de la capacidad de render al consentimiento humano en `/opsx:explore`. En una ejecución despachada no hay nadie a quien preguntar. Esa puerta, por sí sola, ya termina el intento.

### Mi hipótesis

T-99 entró en la cola por error. Su texto ya prescribe sesión interactiva. La acción correcta es sacarla del despachador y trabajarla contigo delante, empezando por `/opsx:explore` para presentar y consentir la capacidad de render.

### Pregunta para ti

¿Quieres que retiremos T-99 de la cola y la abramos ahora en interactivo? Si prefieres mantenerla despachable, hay que resolver antes dos cosas: qué dependencia de render eliges, y quién la instala fuera del carril.

No marqué ningún criterio de aceptación. El estado de la tarea lo mueve el despachador.
Rama: task/T-99
Log: .backlog/.dispatch/T-99/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-15 23:31
---
Respuesta al bloqueo: retiramos T-99 de la cola del despachador y la trabajamos en sesion interactiva, tal y como su propia descripcion ya prescribe. El diagnostico del intento 1 es correcto en los tres puntos. En esta sesion el CLI openspec si esta disponible en el PATH, asi que el carril path:sdd se puede cumplir aqui. La instalacion de la dependencia de render la hace una persona delante. La puerta de artefacto arquitectonico se resuelve en /opsx:explore con consentimiento explicito. La rama task/T-99 solo contenia un auto-guardado del tablero ya caducado, sin codigo, asi que la sesion parte de main.
---

<<<<<<< HEAD
created: 2026-09-16 09:59
=======
created: 2026-09-16 07:59
>>>>>>> c62941b2a (chore(backlog): sync board state (T-99 -> Done))
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
