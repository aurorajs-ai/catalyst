---
route: /production-planning/production-center
---

# Centros de producción

Un centro de producción es una ubicación de la planta (una nave, por ejemplo) donde se fabrica. Es la raíz de los datos de la planta: las salas y los equipos cuelgan de un centro, y cada campaña se ejecuta en uno. Lo mantienen las personas que administran los datos maestros.

Esta pantalla sigue el funcionamiento común de los listados y los formularios: consulta [Listados](/manual/general.02-listados) y [Formularios](/manual/general.03-formularios).

## Preparar los datos maestros de la planta

<!-- process: prepare-master-data -->

Antes de planificar la primera campaña hay que describir la planta. Sigue este orden, porque cada paso usa los datos del anterior:

1. En esta pantalla, crea los centros de producción: consulta [Crear un centro de producción](/manual/production-planning.production-center#production-planning.production-center.crear-un-centro-de-produccion).
2. Si hay equipos fijos, crea las salas de cada centro: consulta [Crear una sala](/manual/production-planning.room#production-planning.room.crear-una-sala).
3. Revisa los procesos y sus requisitos de peso y de equipo: consulta [Procesos](/manual/production-planning.process#production-planning.process.que-requisitos-tiene-un-proceso). La aplicación ya incluye los procesos habituales, así que este paso solo hace falta si necesitas cambiar o añadir alguno.
4. Crea los equipos, con los procesos que puede realizar cada uno: consulta [Crear un equipo](/manual/production-planning.equipment#production-planning.equipment.crear-un-equipo).
5. Crea los productos que se fabricarán: consulta [Crear un producto](/manual/production-planning.product#production-planning.product.crear-un-producto).

Con estos datos ya puedes [planificar una campaña](/manual/production-planning.production-order-header#production-planning.production-order-header.planificar-una-campana).

## Crear un centro de producción

1. Pulsa **Nuevo Centro de producción**.
2. Escribe el **Nombre** (obligatorio, hasta 255 caracteres).
3. Pulsa **Crear**.

El centro aparece en la lista, que muestra el **ID de fila** y el **Nombre**. Para cambiar el nombre o eliminar un centro, usa el menú de la fila: consulta [Actuar sobre una fila](/manual/general.02-listados#general.02-listados.actuar-sobre-una-fila).
