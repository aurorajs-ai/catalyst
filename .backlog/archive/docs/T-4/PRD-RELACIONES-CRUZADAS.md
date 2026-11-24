---
id: doc-9
title: PRD — Relaciones entre bounded contexts
type: specification
created_date: '2026-09-10 00:39'
---
# PRD — Relaciones entre bounded contexts: cómo se declaran y cómo se sirven

> **Estado**: implementado por el cambio OpenSpec `generate-cross-bc-drizzle-relations`. Escrito el
> 2026-09-07 al destapar el defecto verificando a mano el panel de facturación; reescrito el
> 2026-09-09 para describir el mecanismo que hay, no el que faltaba. Tarea de backlog: **T-4**.
>
> Todo dato numérico está **medido** contra el repositorio, no estimado. Donde algo no se ha
> comprobado, se dice — el apartado 9 es esa lista.

## 1. Qué resuelve este documento

Un agregado declara en su YAML una relación cuyo destino vive en **otro** bounded context. El
generador la emite en todas las capas, incluida la que tiene que resolverla. Este documento explica
por dónde pasa, por qué el punto de ensamblaje es inevitable, y qué se decidió descartar.

## 2. La cadena completa, capa por capa

| Capa | Qué hace con una relación cruzada | Dónde |
| --- | --- | --- |
| YAML del agregado | La **declara** (`relationship.modulePath` apuntando a otro contexto) | `blueprint/<bc>/<módulo>.aurora.yaml` |
| Field schema | La **declara** como `type: 'relation'` | `backend/.../domain/<bc>-<módulo>.field-schema.ts` |
| SDL y fragmento GraphQL | **Selecciona** el bloque de navegación | `backend/src/@api/<bc>/<módulo>/graphql/`, `frontend/.../data-access/` |
| Columnas del listado | **Piden** `relation: { association }` | `frontend/.../<módulo>.columns.ts` |
| Esquema Drizzle | Crea la **columna** de clave ajena y su índice | `backend/.../drizzle/<bc>-drizzle-<módulo>.schema.ts` |
| **Relaciones Drizzle** | La **declara** en el punto de ensamblaje fusionado | `backend/src/@config/drizzle/aurora-drizzle-schema.ts` |

La última fila la escribe el generador, no una persona. Sus entradas siguen siendo editables y se
reconcilian por `.origin` como cualquier otro artefacto generado, pero nadie tiene que acordarse de
añadirlas: salen del mismo YAML que ya produce el campo de GraphQL.

## 3. Por qué existe un punto de ensamblaje, y por qué no se puede quitar

Los ficheros `<bc>.relations.ts` que genera el CLI llaman a `defineRelations` sobre el esquema de
**su propio** contexto. Ahí `r.<tablaDeOtroContexto>` no es direccionable: la tabla no está en ese
mapa. Meterla para hacerla direccionable sería colar una tabla ajena dentro del esquema de un
contexto, que es justo la frontera que se quiere mantener visible.

Por eso las entradas cruzadas viven segregadas en un bloque con nombre propio, `crossBcRelations`,
construido con `defineRelationsPart` sobre el esquema fusionado. **Tenerlas juntas y nombradas ES la
frontera visible**, no lo contrario.

Ese punto de ensamblaje **no se puede eliminar**, y conviene decirlo claro porque es el error más
fácil de cometer al leer este documento: el objeto `relations` que recibe `drizzle()` debe llevar,
para cada tabla, la unión completa de sus relaciones. Drizzle no tiene un canal por modelo como el
que daban los decoradores de `sequelize-typescript`, donde cada modelo declaraba sus asociaciones
por su cuenta y la librería las recogía al arrancar. Lo que este cambio quitó fue el
**mantenimiento a mano** de ese punto, no el punto.

## 4. Cómo llega una relación cruzada a la capa que la resuelve

El generador emite la entrada como consecuencia mecánica del YAML, igual que emite el campo de
GraphQL. Cuatro propiedades que lo hacen fiable:

1. **Se escribe por entrada, no por fichero.** `upsertCrossBcRelationEntry` inserta o sustituye una
   propiedad y deja intactas las demás.
2. **Cualquiera de los dos extremos completa la pareja.** Generar un módulo actualiza sus propias
   entradas y reevalúa toda relación declarada en otro sitio que apunte a él. Así que el orden deja
   de importar: si al generar A su destino B todavía no existe, generar B más tarde cierra A→B por sí
   solo, sin que nadie tenga que volver atrás.
3. **Un destino que no resuelve se salta Y SE REPORTA.** El generador imprime
   `[CROSS-BC RELATION SKIPPED] <origen> -> <destino> (motivo)`. Una declaración en el YAML no es
   prueba de que el destino exista: hoy hay doce referencias declaradas cuyo módulo o contexto no
   está generado. El silencio era el defecto; no vale reintroducirlo en otro sitio.
4. **Generar en un orden o en otro converge a ficheros idénticos.** Es criterio de aceptación, con su
   prueba.

## 5. Declarar una relación cruzada es una decisión de SUPERFICIE DE CONSULTA

Esto es lo que hay que entender antes de añadir una relación cruzada nueva, y no estaba escrito en
ninguna parte.

Registrar la relación no solo permite **cargar** el objeto relacionado. Permite **referenciar sus
columnas** desde `where`, `order` y `aggregation`, y ahí no hay lista de columnas permitidas:
`resolveColumn` indexa la tabla unida por el resto de la ruta con punto, sea cual sea la columna.
No se limita a las columnas que expone el tipo de GraphQL, ni a las marcadas `filterable` o
`sortable` — esos son metadatos del frontend y no gobiernan el backend.

Lo que sí acota:

| Barrera | Qué impide |
| --- | --- |
| La relación tiene que estar declarada en el `FieldSchema` **y** en el registro fusionado | Un cliente no puede inventarse una relación: se rechaza con `Unknown relation` |
| El guardián de propiedades enmascaradas | Rechaza con 403 una propiedad `secret` o `password`, **también** por la vía relacional |
| El permiso de lectura del agregado **padre** | Es el único permiso que se comprueba |

Lo que **no** acota: nada limita qué columna no enmascarada del contexto destino se puede
referenciar. Quien tenga el permiso de lectura del padre puede referenciar cualquier columna del
destino que no sea `secret` ni `password`.

Antes esto lo contenía un accidente: cada entrada la escribía una persona, así que había pocas. Con
el generador emitiéndolas, **declarar un `relationship` con un `modulePath` de otro contexto amplía
la superficie de consulta a través de una frontera**, en silencio. Tenlo presente al escribir el
YAML, no al depurar.

### Resolución T-22 (cerrado)

T-22 medía originalmente el arreglo en `packages/core-back` (`resolveColumn` y el guardián de
propiedades enmascaradas). La medición dijo otra cosa: el vector real de fuga es `where`, que
compila a través de `relationsFilterToSQL` (Drizzle) hacia un `EXISTS` sobre el pivote, y ese camino
nunca pasa por `resolveColumn`. `order` y `aggregation` sí resuelven a través de
`DrizzleCriteria.resolveColumn`, pero solo a un salto y solo sobre relaciones *to-one*; `hubApp.accounts`
es *to-many*, así que un `order`/`aggregation` por esa vía ya fallaba antes con un 500
(`assertJoinableRelations`), no con una fuga silenciosa. Un arreglo en `resolveColumn` no habría
cerrado el caso.

Por eso el cierre se hizo en la frontera de lectura de HUB, no en el framework: los cuatro handlers
de lectura de `HubApp` (`hubGetApps`, `hubFindApp`, `hubFindAppById`, `hubPaginateApps`) rechazan con
403 cualquier referencia del cliente a la relación `accounts` desde `where` (raíz, o anidada bajo
`and`/`or`/`not` a cualquier profundidad, multi-salto, forma de existencia, o clave literal con
punto), desde `order[].field` o desde `aggregation.fields[].field` / `aggregation.groupBy[]`, antes
de sanear los eager-loads y antes de llamar al servicio. Es una función pura nueva en
`@app/hub/app/shared/functions/` (`hubAssertNoAccountsReference`), no un mecanismo nuevo del
framework ni un cambio de contrato de generación.

La superficie general que este apartado describe — las demás relaciones cruzadas registradas,
incluida `hubApp.application` — **sigue abierta y sin acotar**. Se documenta sin garantía, no se
cierra: no hay un segundo caso demostrado, y el diseño general (limitar a la columna clave, o un
mapa agregado→contexto en tiempo de ejecución) rompería ocho columnas admin vivas que hoy filtran u
ordenan por una columna cruzada no clave. Un módulo `.get` y la visibilidad del frontend no prueban
que quien llama esté autorizado a sondear las columnas del contexto destino.

Detalle completo, alternativas descartadas (incluida la B — restricción de relaciones por llamada en
`core-back`, y la C — regla general de solo-clave) y las specs de aceptación:
`openspec/changes/close-hub-accounts-query-oracle/`.

## 6. Alcance real, medido

Barriendo todos los `*.aurora.yaml`, contando también las propiedades del pivote de una relación
*many-to-many* (que se generan como módulo propio):

| Contextos | Referencias | Módulos |
| --- | --- | --- |
| business-partner-portal → common | 8 | legal-entity, partner-address |
| business-partner-portal → iam | 5 | business-partner, partner-address, partner-contact, supplier-document |
| production-planning → iam | 3 | production-order-position, production-order-position-event |
| dashboard → iam | 2 | layout |
| hub → iam | 2 | app |
| o-auth → iam | 2 | credential |
| reporting → iam | 2 | report |
| support → iam | 2 | comment, issue |
| biller → iam | 1 | billing-run |
| hub → o-auth | 1 | app |
| iam → o-auth | 1 | account |
| whatsapp → iam | 1 | message |

**Total: 30 referencias cruzadas, 12 parejas de contextos.** De ellas:

| Estado | Cuenta |
| --- | --- |
| Declaradas en el punto de ensamblaje y resolviendo | 18 |
| Sin alcanzar: el contexto o el módulo no está generado en `backend/src/@app` | 12 |

Las 18 están fijadas en `backend/src/@config/drizzle/aurora-drizzle-schema.spec.ts`
(`CROSS_BC_INVENTORY`), que comprueba el destino de cada entrada y el invariante de unión por tabla:
toda relación propia sobrevive por referencia, y el número de claves fusionadas es exactamente
propias más cruzadas. Un regenerado que perdiera una entrada, o que añadiera una de más, pone la
prueba en rojo.

## 7. El modo silencioso no existe

El documento original describía dos modos de fallo — uno ruidoso, que rechazaba la consulta entera
con `Unknown relation`, y uno silencioso, que devolvía filas con la columna en blanco — y decía que
faltaba saber qué decidía cuál tocaba.

**La subtarea T-4.1 lo midió y refutó el modo silencioso.** `defineRelations` da a una tabla sin
relaciones propias una entrada `relations: {}`, y un objeto vacío es verdadero en JavaScript. Así
que la guarda `if (!tableRelations) return` nunca toma la salida temprana para una tabla real del
esquema fusionado: `assertKnownRelations` **siempre** valida y siempre lanza ante una relación no
registrada. El camino silencioso solo existe cuando falta `db._` entero, que es un mock de test y
nunca producción.

Consecuencia: la columna Tenant en blanco de `/business-partner-portal/supplier-document`, que era
el ejemplo del modo silencioso, tiene **otra causa**. Esa relación está declarada y resuelve. Queda
como tarea propia (**T-17**), sin medir todavía.

## 8. Lo que se descartó, y por qué

El documento original ponía tres opciones sobre la mesa. Ninguna se aplicó tal cual, y conviene que
quede escrito por qué, para que nadie las reabra sin el dato que las cerró.

**Cortar la emisión en origen** — que el generador dejara de emitir la selección cruzada — se
descartó por medición: de las 30 referencias, 16 ya se resolvían y nueve las consume la interfaz de
verdad, como columna, filtro u orden. Cortar la emisión habría borrado columnas que funcionan, sin
nada que las sustituyera.

**Servir la relación por un puerto entre contextos** se descartó por imposibilidad, no por coste. El
patrón de puertos existe y está en uso en decenas de ficheros, pero todos sus métodos son de clave
única: ninguno acepta un lote de identificadores y devuelve un mapa, y el proyecto no tiene ninguna
convención de agrupación por lotes. Servir una columna de un listado
paginado por esa vía exigiría inventar infraestructura de agrupación que no existe en el proyecto, y
los dos casos *many-to-many* no tienen forma de resolverse así.

**Meter las tablas de otros contextos en el esquema de cada BC** sigue descartado, y es importante no
confundirlo con lo que se hizo. Esa opción rompía el aislamiento entre contextos. El mecanismo
implementado **no**: las entradas cruzadas están segregadas en un bloque propio del punto de
ensamblaje, y los `<bc>.relations.ts` siguen conteniendo únicamente tablas de su contexto.

**Prohibirlo en el YAML** queda vivo como pregunta abierta (**T-4.4**), no descartado: ahora que la
relación se sirve, la pregunta ya no es si el YAML debe rechazarla, sino si hay casos en que deba
hacerlo.

## 9. Lo que este documento NO ha comprobado

Dicho para que nadie lo dé por hecho:

- **Si las 16 entradas que ya existían coinciden byte a byte con lo que emite el generador.** Se
  comprobó para las dos de `dashboard`, y coincidían. Las otras catorce no se han regenerado; la
  prueba del apartado 5 las cubre, en el sentido de que un regenerado que difiriera la pondría en
  rojo.
- **Si alguna pantalla depende de una relación cruzada para algo más que enseñarla.** Si alguna la
  usa para decidir, un dato ausente no es una columna vacía sino una decisión mal tomada.
- **Qué pasa con las doce referencias cuyo módulo no está generado.** Hoy se saltan y se reportan.
  Cuando se genere su módulo, la pareja se cierra sola; nadie ha comprobado que esos módulos deban
  generarse.
- **La sonda de arranque de DI** (`app.e2e-spec`) no se ejecutó para este cambio, porque arranca
  contra la base de datos de desarrollo. Lo que esa sonda vigila aquí —un objeto de relaciones mal
  formado— lo afirma la prueba del apartado 5, que comprueba `targetTable` y `sourceTable` de las 18
  entradas al cargar el módulo.

## 10. Seguimientos abiertos

| Tarea | Qué queda |
| --- | --- |
| **T-4.3** | Los siete casos declarados que ningún consumidor lee: borrarlos o servirlos |
| **T-4.4** | Decidir si el validador del esquema debe rechazar algún `modulePath` cruzado |
| **T-17** | La causa real de la columna Tenant en blanco de `supplier-document` |
| **T-19** | `HR-BRIDGES-001` no alcanza el punto de ensamblaje: sus rutas no lo cubren |
| **T-22** | Cerrado. La frontera de lectura de HUB rechaza `accounts` en `where`/`order`/`aggregation` de los cuatro handlers de lectura de `HubApp` (apartado 5, "Resolución T-22"). La superficie general de las demás relaciones cruzadas sigue abierta y sin acotar, documentada sin garantía; un segundo caso demostrado reabre el diseño general. Detalle: `openspec/changes/close-hub-accounts-query-oracle/` |
| — | `BR-HUB-APP-003` enumera tres capas de defensa; la revisión de seguridad midió que son **cuatro**: falta el guardián de propiedades enmascaradas, que es el que cierra la vía de `aggregation` |
| — | La deriva acumulada de plantillas en los módulos ya generados, ajena a este cambio |
| — | `billing-run.cross-context.spec.ts` vigila que el módulo no pida ninguna relación cruzada. Sigue pasando, pero defiende un apaño que este cambio dejó sin motivo: esa relación ahora resuelve, y la columna Cuenta se podría restituir |
