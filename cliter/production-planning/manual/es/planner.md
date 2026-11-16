---
route: /production-planning/planner
---

# Planificador

El planificador sirve para decidir qué operarios trabajan en cada lote. A la izquierda están los operarios y a la derecha las tarjetas de los lotes: se asigna un operario arrastrándolo a la tarjeta de un lote. La usa el personal técnico, normalmente al empezar la jornada.

## Qué muestra la pantalla

- A la izquierda, la lista de **operarios** (las personas con el rol de operario), con un buscador **Buscar operarios...**. Si un operario ya está asignado a algún lote, un contador rojo sobre sus iniciales indica a cuántos. Si no hay ninguno, aparece «No hay operarios disponibles.»
- A la derecha, una tarjeta por **lote** con su código, el estado, el producto y su referencia, el número de **Lote**, el peso registrado en la pesada inicial, el centro de producción y la fecha estimada de fin de la campaña. El círculo de la tarjeta indica el avance de la campaña: el peso procesado frente al peso objetivo, hasta el 100 %.
- Encima de las tarjetas, el buscador **Buscar lotes o productos...** (por código, por número de lote o por el nombre o la referencia del producto) y el botón **Centro**, para ver solo los lotes de los centros que marques. Pulsa **Limpiar filtro** para quitar esa selección. Si ningún lote coincide, aparece «Ningún lote coincide con tu búsqueda.»

## Asignar un operario a un lote

1. Busca el lote, si hace falta.
2. Arrastra al operario desde la lista de la izquierda hasta la zona **Suelta aquí los operarios** de la tarjeta del lote.

El operario aparece en la tarjeta y su contador sube. Sigue en la lista de la izquierda, porque puede trabajar en varios lotes. Si ya estaba asignado a ese lote, aparece el aviso «Este operario ya está asignado a este lote.»

El cambio es inmediato: el operario, aunque tenga el panel abierto, ve aparecer el lote sin refrescar. Para verlo, además, la campaña del lote debe estar aprovisionada: consulta [Aprovisionar una campaña](/manual/production-planning.production-order-header#production-planning.production-order-header.aprovisionar-una-campana).

## Cambiar un operario de lote

Arrastra al operario desde la tarjeta de un lote hasta la de otro. Se retira del primero y se asigna al segundo.

## Quitar un operario de un lote

Pulsa la **X** junto al operario en la tarjeta, o arrástralo desde la tarjeta hasta la lista de la izquierda. Su contador baja y el lote desaparece de su panel.

También puedes elegir los operarios al crear o editar el lote en la campaña: consulta [Crear un lote](/manual/production-planning.production-order-header#production-planning.production-order-header.crear-un-lote).
