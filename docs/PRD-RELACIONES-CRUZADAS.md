# PRD — Relaciones entre bounded contexts: el generador promete lo que la capa de datos no puede servir

> **Estado**: propuesta, sin implementar. Escrito el 2026-09-07 tras destapar el fallo verificando
> a mano el panel de control de facturación. Tarea de backlog asociada: **AU-4**.
>
> Todo dato numérico de este documento está **medido** contra el repositorio en esa fecha, no
> estimado. Donde algo no se ha comprobado, se dice.

## 1. El problema en una frase

Un agregado puede declarar en su YAML una relación hacia otro bounded context, y el generador emite
esa relación en **todas** las capas menos en la única que tiene que resolverla.

## 2. Qué se rompe, en concreto

El **listado de ejecuciones** cargaba vacío. La tabla decía "No se encontraron procesos de
facturación" sobre cinco filas que sí estaban en la base de datos, porque la columna "Cuenta" pedía
la relación y el servidor rechazaba la consulta entera:

```
Unknown relation "launchedByAccount" requested on "BillerBillingRun"
— no such relation is declared in the schema.
Check the `relations` DSL block for a typo or a stale field.
```

> **Corrección medida (2026-09-07).** La primera versión de este documento atribuía el fallo a la
> **mutación de lanzamiento**, y eso era falso. La mutación funciona: la ejecución se crea y el
> pipeline entero corre. Lo que fallaba era el refresco del listado que el panel lanza justo
> después, y de ahí venía el síntoma que se observó ("el aviso de error aparece y no aparece
> ninguna fila"). Se comprobó leyendo la cadena completa de lectura: el resolver de lanzamiento no
> pasa ninguna restricción, `findById` ya la sustituye por `{}`, y la cláusula `with` de Drizzle se
> deriva **exclusivamente** de `queryStatement.relations`. Un arreglo que se aplicó en ese handler
> (pasar `{ relations: {} }` en lugar de `undefined`) era, por tanto, **inerte**, y se ha revertido.

## 3. La cadena completa, capa por capa

Cada fila se comprobó abriendo el fichero.

| Capa | Qué hace con una relación cruzada | Fichero |
| --- | --- | --- |
| YAML del agregado | La **declara** | `cliter/biller/billing-run.aurora.yaml:51-62` |
| Field schema | La **declara** como `type: 'relation'` | `backend/.../domain/biller-billing-run.field-schema.ts:54-59` |
| SDL y fragmento GraphQL | **Selecciona** el bloque de navegación completo | `frontend/.../data-access/billing-run.graphql.ts` |
| Columnas del listado | **Pide** `relation: { association }` | `frontend/.../billing-run.columns.ts:61-65` |
| Esquema Drizzle | Crea la **columna** y su índice | `backend/.../drizzle/biller-drizzle-billing-run.schema.ts:27,45` |
| **Relaciones Drizzle** | **La omite deliberadamente** | `backend/.../biller.relations.ts:83-85` |

La omisión no es un olvido. El constructor de relaciones tiene la regla escrita y la aplica:

```ts
// packages/cli/src/generator/domain/relations-builder.ts
function isSameBoundedContext(schema, property): boolean {
  return property.relationship!.modulePath.split('/')[0]
       === toKebabCase(schema.boundedContextName);
}
...
if (!isSameBoundedContext(schema, property)) return null;   // línea 146
```

**La regla existe en un solo sitio y no viaja.** Ninguna de las diez plantillas que emiten sobre
`relationship.modulePath` comprueba si el destino cruza de contexto. Se verificó una por una.

## 4. Por qué la regla es correcta y el problema no es ella

El esquema que recibe `defineRelations` contiene **únicamente** las tablas del propio bounded
context. Se comprobaron los doce ficheros `*.relations.ts` del proyecto: ninguno importa una tabla
de otro contexto. Declarar la relación exigiría meter la tabla de `iam` dentro del esquema de
`biller`, que es exactamente el acoplamiento que el patrón de puertos cross-BC existe para evitar
(ver `backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`).

Es decir: **la capa de relaciones hace lo correcto al omitirla.** Lo incoherente es que el resto de
capas la prometan.

## 5. Alcance real, medido

No es un caso aislado de `biller`. Barriendo todos los `*.aurora.yaml` del repositorio:

| Contextos | Referencias | Módulos afectados |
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

**Total: 30 referencias cruzadas, 12 parejas de contextos, unos 18 módulos.**

## 6. Los dos modos de fallo, y por qué solo uno se ve

Esto es lo más importante del documento, porque explica que el problema lleva meses ahí sin que
nadie lo note.

Los dos modos son reales y están medidos. Lo que **no** está explicado es qué decide cuál de los dos
te toca, y esa es la pregunta que hay que responder antes de arreglar nada.

**Modo silencioso.** Medido en `/business-partner-portal/supplier-document`: la paginación pide
`relations: { tenant: true, businessPartner: true, purchaseInvoiceHeader: true }`, el servidor
responde `total: 1` **sin ningún error**, y la columna **Tenant** sale en blanco. `tenant` no está
declarada en `businessPartnerPortalSupplierDocument` dentro de
`business-partner-portal.relations.ts` — solo lo están `businessPartner` y `purchaseInvoiceHeader`.
Un dato que falta y nadie avisa.

**Modo ruidoso.** Medido en `/biller/billing-run` **antes del arreglo local de esta rama**, que
quitó la columna "Cuenta" y con ella la petición (una regresión la devolvería, y por eso
`billing-run.cross-context.spec.ts` la vigila). Entonces la paginación pedía
`relations: { launchedByAccount: true }` y el servidor rechazaba la consulta entera con el mensaje
del apartado 2. Cero filas.

**La misma forma de petición, dos respuestas opuestas.** La sospecha está en
`assertKnownRelations` (`packages/core-back/.../drizzle-base.repository.ts`), que empieza con
`if (!tableRelations) return;`: cuando el registro de relaciones no resuelve la tabla del agregado,
la comprobación se salta por completo y la relación desconocida se ignora en silencio. Eso
explicaría el modo silencioso, pero **no se ha confirmado** cuál de las dos tablas resuelve su
registro y cuál no. Hasta saberlo, cualquier estimación de cuántos de los 30 casos revientan y
cuántos callan es una conjetura.

Por eso el fallo llevaba meses invisible: donde calla, un listado con una columna vacía se lee como
"ese dato no está informado", no como un defecto.

## 7. Qué proponemos hacer

Tres opciones, con lo que cuesta cada una. La recomendación va después.

### Opción A — Que el generador respete su propia regla

Llevar `isSameBoundedContext` de `relations-builder.ts` a un sitio que las plantillas puedan
consultar, y aplicarla en cada punto de emisión: fragmento GraphQL, columnas, resolvers, SDL y
field schema. El escalar de clave ajena (`launchedByAccountId`) se sigue emitiendo **siempre**; lo
que se omite es el bloque de navegación y la entrada `type: 'relation'`.

- **A favor**: arregla los 18 módulos de una vez y cierra la incoherencia en su origen. Ningún
  módulo futuro vuelve a caer.
- **En contra**: es modo framework, toca el contrato de generación, y obliga a regenerar. Hay que
  decidir qué se hace con los módulos ya generados que hoy llevan la selección.

### Opción B — Servir la relación de verdad

Permitir que la capa de relaciones exprese relaciones cruzadas, metiendo las tablas necesarias de
otros contextos en el esquema de cada BC.

- **A favor**: la relación funciona, y el dato deja de estar vacío en los listados.
- **En contra**: rompe el aislamiento entre contextos, que es una decisión arquitectónica
  deliberada de este proyecto. Convierte un acoplamiento hoy imposible en algo rutinario.
  **No la recomendamos**, y se documenta para que quede constancia de que se valoró.

### Opción C — Prohibirlo en el YAML

Que el validador del esquema rechace un `modulePath` que cruce de contexto, obligando a resolver el
dato por un puerto cross-BC.

- **A favor**: el error aparece al escribir el YAML, no meses después en producción.
- **En contra**: por sí sola no arregla los 30 casos que ya existen; hay que migrarlos igual. Y deja
  sin respuesta la pregunta legítima de cómo enseñar el email de la cuenta que lanzó una ejecución.

### Recomendación

**A, y luego C.** Primero que el generador deje de prometer lo que no puede servir, que es el
defecto. Después el validador, para que el YAML avise en el momento de escribirlo en vez de dejar
que el caso llegue a la interfaz.

La B se descarta salvo que el equipo decida cambiar la postura sobre el aislamiento entre
contextos, que es una conversación mucho mayor que este defecto.

**Cómo se enseña el dato cuando de verdad hace falta**: por el puerto cross-BC, que es el mecanismo
que el proyecto ya tiene y documenta. Para el caso concreto de la ejecución de facturación, la
alternativa más barata es no enseñar el email y quedarse con el identificador, porque el panel no
lo necesita para operar.

## 8. Cómo sabremos que está resuelto

- Pulsar Facturar con un periodo y un ciclo válidos crea la ejecución y la muestra en la tabla.
- Ninguna columna de ningún listado muestra un valor vacío por una relación que el backend no puede
  resolver: o el dato se resuelve, o la columna no existe.
- Existe una prueba que falla si una plantilla vuelve a emitir una selección de relación cruzada.
- Los 18 módulos afectados están revisados, no solo `biller`.

## 9. Lo que este documento NO ha comprobado

Dicho para que nadie lo dé por hecho:

- **Qué decide si un caso revienta o calla.** Es el hueco más importante del documento. Se midieron
  dos módulos y dieron respuestas opuestas ante la misma forma de petición. Hay una hipótesis
  concreta en el apartado 6 (`if (!tableRelations) return;`) y **no está confirmada**; sin
  confirmarla no se sabe cuántos de los 30 casos revientan.
- **Si el modo silencioso afecta a los 18 módulos o solo a algunos.** Se midió uno
  (`supplier-document`), y la lista cargó con la columna vacía. Los otros diecisiete no se
  abrieron.
- **Si alguna pantalla depende hoy de ese dato** para algo más que enseñarlo. Si alguna lo usa para
  decidir, el modo silencioso no es una columna vacía sino una decisión mal tomada.
- **Cuántos puntos de emisión hay que tocar exactamente.** Se contaron diez plantillas que emiten
  sobre `modulePath`; cuáles de ellas deben cambiar hay que decidirlo leyéndolas una a una.
