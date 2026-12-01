---
route: /tools/table-view
---

# Vistas de tabla

Esta pantalla muestra las vistas que las cuentas han guardado de los listados de la aplicación: una combinación con nombre de filtro, orden y columnas que se aplica a un listado. Sirve para consultar qué vistas existen y cuáles se comparten. Es una pantalla de solo lectura.

## Consultar las vistas guardadas

Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra una fila por vista, con su **ID de fila**, la **Tabla** a la que pertenece, el **Nombre**, si está **Compartida**, si es la **Vista predeterminada** y su **Estado**. Si no hay ninguna, aparece el mensaje «No hay vistas de tabla guardadas.»

| Columna | Qué cuenta |
| --- | --- |
| **Tabla** | El identificador del listado al que pertenece la vista, con la forma `área.pantalla.listado` (por ejemplo, `iam.tag.list`). |
| **Nombre** | El nombre que su propietario dio a la vista. |
| **Compartida** | Indica si la vista la comparte su propietario con un tenant, o es personal. |
| **Vista predeterminada** | Indica si es la vista automática de una cuenta para ese listado. Esta vista guarda solo la disposición de las columnas (cuáles se ven, su orden y las fijadas) y se llama `default`. |
| **Estado** | Lo que la vista guarda: el filtro, el orden y las columnas. |

Ten en cuenta:

- En esta pantalla no se crean, editan ni eliminan vistas: cada cuenta gestiona las suyas.
- Una vista personal solo la ve su propietaria. Una vista compartida la ven las cuentas del tenant en el que se comparte, y las de los tenants que dependen de él, siempre que tengan permiso para ver ese listado.
- Al eliminar una cuenta se eliminan sus vistas personales; sus vistas compartidas se conservan.
