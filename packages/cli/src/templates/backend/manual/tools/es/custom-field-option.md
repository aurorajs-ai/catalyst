---
route: /tools/custom-field-option
---

# Opciones de campos personalizados

Esta pantalla reúne las opciones entre las que se elige en los campos personalizados de tipo **Selección** y **Selección múltiple**. Cada opción pertenece a una definición de campo y tiene un código y una etiqueta que se puede traducir. Para ver cómo encajan las opciones en el proceso completo de campos personalizados, consulta [Campos personalizados: grupos](/manual/tools.custom-field-group).

## Consultar las opciones

Abre **Opciones** dentro de **Campos** en el menú de la herramienta. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra, para cada opción, su **ID de fila**, la **Definición** a la que pertenece, su **Código** y su **Etiqueta** en el idioma que estás usando. Puedes buscar por **Definición**, **Código** y **Etiqueta**. Si no hay resultados, aparece el mensaje «No se encontraron opciones de campos personalizados.»

## Editar la etiqueta de una opción

Para abrir el formulario y guardarlo, consulta [Formularios](/manual/general.03-formularios). Estos son los campos de esta pantalla:

1. **Código**: obligatorio, hasta 64 caracteres. Es el identificador de la opción dentro de su definición y no se puede cambiar una vez creada.
2. **Etiqueta**: opcional, hasta 128 caracteres. Es el nombre que ven las personas al elegir la opción.

Si intentas cambiar el **Código** de una opción ya creada, la pantalla no guarda y avisa de que el código es inmutable tras la creación.

## Traducir la etiqueta

La etiqueta se guarda por idioma. Una opción sin etiqueta en un idioma muestra ese idioma en rojo en el menú de traducciones.

1. En la fila de la opción, pulsa el icono de idiomas (junto al menú de los tres puntos).
2. Elige el idioma que quieres añadir o corregir.
3. Escribe la **Etiqueta** en ese idioma. El **Código** aparece bloqueado: solo se traduce la etiqueta.
4. Pulsa **Guardar**.

La opción queda traducida y vuelves a la lista.

## Borrar una traducción

1. Abre la traducción de un idioma que no es el principal, como se explica en la sección anterior.
2. Pulsa **Borrar traducción**.
3. Lee el aviso de confirmación y pulsa **Borrar traducción** para confirmar, o **Cancelar** para dejarlo como está.

La etiqueta de ese idioma desaparece y la opción sigue existiendo en los demás idiomas.

## Eliminar una opción

Para eliminar una fila y confirmar el aviso, consulta [Listados](/manual/general.02-listados#general.02-listados.eliminar-una-fila).
