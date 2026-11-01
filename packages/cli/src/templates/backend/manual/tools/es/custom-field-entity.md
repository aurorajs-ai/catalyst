---
route: /tools/custom-field-entity
---

# Entidades de campos

Esta pantalla lista los elementos de la aplicación a los que se pueden asociar campos personalizados (por ejemplo, las etiquetas). Sirve para decidir cuáles se ofrecen al configurar un [grupo de campos](/manual/tools.custom-field-group). Cada módulo de la aplicación que admite campos personalizados aparece aquí por sí mismo, sin que nadie tenga que darlo de alta.

## Consultar las entidades registradas

Abre **Entidades** en el menú de **Herramientas**. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra, para cada entidad, su **ID de fila**, su **Tipo de entidad**, su **Etiqueta** y si está **Activo**. Si no hay resultados, aparece el mensaje «No se encontraron entidades de campo.»

## Activar o desactivar una entidad

Solo las entidades activas se ofrecen al elegir las entidades de un [grupo de campos](/manual/tools.custom-field-group).

1. En la fila de la entidad, abre el menú de los tres puntos y elige **Editar**.
2. Activa o desactiva el interruptor **Activo**.
3. Pulsa **Guardar**.

La lista refleja el cambio. Tu decisión se mantiene aunque la aplicación se reinicie: una entidad que desactivas no se vuelve a activar sola. Para el resto de pasos del formulario, consulta [Formularios](/manual/general.03-formularios).

## Cambiar la etiqueta de una entidad

La **Etiqueta** es el nombre legible que se muestra al elegir entidades en un grupo de campos. Si está vacía, se muestra el **Tipo de entidad**.

1. Abre el formulario de la entidad con **Editar** en el menú de su fila.
2. Escribe la nueva **Etiqueta** (máximo 128 caracteres).
3. Pulsa **Guardar**.

La aplicación puede volver a establecer la etiqueta cuando se reinicia, así que un cambio manual no es definitivo.

## Crear o eliminar una entidad

Normalmente no hace falta: las entidades se registran solas. El formulario de creación pide un **Tipo de entidad** (obligatorio, máximo 128 caracteres, único) que debe coincidir exactamente con el nombre que usa el módulo que lo registra; consulta antes con quien administra la aplicación. Para el resto de pasos, consulta [Formularios](/manual/general.03-formularios) y [Listados](/manual/general.02-listados).
