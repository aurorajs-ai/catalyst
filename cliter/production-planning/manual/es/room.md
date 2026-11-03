---
route: /production-planning/room
---

# Salas

Una sala es un lugar de un centro de producción donde se hace el trabajo. Los equipos fijos se asocian a una sala, y cada lote indica en qué salas se fabrica. Lo mantienen las personas que administran los datos maestros.

Esta pantalla sigue el funcionamiento común de los listados y los formularios: consulta [Listados](/manual/general.02-listados) y [Formularios](/manual/general.03-formularios).

## Crear una sala

Antes, crea el centro al que pertenece: consulta [Crear un centro de producción](/manual/production-planning.production-center#production-planning.production-center.crear-un-centro-de-produccion).

1. Pulsa **Nuevo Sala**.
2. Escribe el **Nombre** (obligatorio, hasta 255 caracteres).
3. Elige el **Centro de producción** (obligatorio).
4. Pulsa **Crear**.

La sala aparece en la lista, con las columnas **ID de fila**, **Nombre** y **Centro de producción**.

## Dónde se usa una sala

- En un [equipo fijo](/manual/production-planning.equipment#production-planning.equipment.crear-un-equipo), para indicar dónde está instalado. Solo se ofrecen las salas del centro del equipo.
- En un [lote](/manual/production-planning.production-order-header#production-planning.production-order-header.crear-un-lote), para indicar en qué salas se fabrica. Solo se ofrecen las salas del centro de la campaña.
- En el [panel de producción](/manual/production-planning.production-dashboard#production-planning.production-dashboard.iniciar-un-evento), para elegir la sala de un evento nuevo entre las del lote.
