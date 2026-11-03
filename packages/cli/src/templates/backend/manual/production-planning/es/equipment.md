---
route: /production-planning/equipment
---

# Equipos

Un equipo es una máquina o un recurso físico que se usa en la fabricación (una mezcladora, una tamizadora...). Cada equipo indica a qué centro pertenece y qué procesos puede realizar. Lo mantienen las personas que administran los datos maestros.

Esta pantalla sigue el funcionamiento común de los listados y los formularios: consulta [Listados](/manual/general.02-listados) y [Formularios](/manual/general.03-formularios).

## Qué muestra la lista

La lista muestra las columnas **ID de fila**, **Nombre**, **Tipo** (**Móvil** o **Fijo**), **Procesos**, **Centro de producción** y **Sala**.

## Crear un equipo

Antes, crea el centro (y la sala, si el equipo es fijo) y revisa los procesos: consulta [Preparar los datos maestros de la planta](/manual/production-planning.production-center#production-planning.production-center.preparar-los-datos-maestros-de-la-planta).

1. Pulsa **Nuevo Equipo**. Se abre un formulario en una página propia.
2. Escribe el **Nombre** (obligatorio, hasta 255 caracteres).
3. Elige el **Tipo** (obligatorio): **Móvil** si el equipo puede usarse en cualquier sala del centro, o **Fijo** si está instalado en una sala.
4. En **Procesos**, elige uno o varios (obligatorio): los procesos que este equipo puede realizar. Solo aparecen los procesos que requieren equipo.
5. Elige el **Centro de producción** (obligatorio).
6. Si el equipo es **Fijo**, elige la **Sala**. Solo se ofrecen las salas del centro elegido, y si cambias de centro se borra la sala que habías elegido. Un equipo **Móvil** no tiene sala.
7. Pulsa **Crear**.

Un equipo siempre necesita al menos un proceso: si lo dejas vacío, la pantalla avisa con «El equipo debe tener al menos un proceso asignado.»

## Editar un equipo

1. En el menú de la fila, elige **Editar**.
2. Cambia los datos que necesites, con las mismas reglas que al crearlo.
3. Pulsa **Guardar**.

Los cambios de procesos de un equipo no modifican los lotes que ya lo tienen asignado: consulta [Crear un lote](/manual/production-planning.production-order-header#production-planning.production-order-header.crear-un-lote).

## Formatos de un equipo

Un formato es una variante o accesorio de un equipo que el técnico puede elegir al asignarlo a un lote (por ejemplo, la malla de 0,7 o la de 0,8 de una tamizadora). Se gestionan al editar el equipo, en la tarjeta **Formatos de equipo**.

1. Edita el equipo.
2. En **Formatos de equipo**, pulsa **Nuevo Formato de equipo**.
3. Escribe el **Nombre** (obligatorio, hasta 255 caracteres) y pulsa **Crear**.

El formato aparece en la tarjeta. Para cambiarlo o eliminarlo, usa el menú de su fila. Al asignar equipos a un lote, cada formato se ofrece como una opción distinta del equipo.
