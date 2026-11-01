---
route: /tools/custom-field-definition
---

# Definiciones de campos personalizados

Cada definición describe un campo personalizado: cómo se llama, de qué tipo es y cómo se comporta en el formulario de la entidad que lo muestra. Cada definición pertenece a un grupo. Esta pantalla la usan las personas que administran los campos personalizados.

## Consultar las definiciones

Abre **Campos** en el menú de la herramienta (dentro de **Campos personalizados**). Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra, para cada definición, su **Clave**, su **Grupo**, su **Label**, su **Tipo**, los **Decimales**, si es **Obligatorio**, **Buscable** y **Filtrable**, su **Orden** y sus **Clases**. Si no hay resultados, aparece el mensaje «No se encontraron definiciones de campos personalizados.»

## Crear una definición

Antes de empezar, el [grupo](/manual/tools.custom-field-group) al que pertenecerá la definición debe existir. Para abrir el formulario, rellenarlo y guardarlo, consulta [Formularios](/manual/general.03-formularios). Estos son los campos de esta pantalla:

1. **Clave**: identifica el campo y debe ser única. No puede superar los 64 caracteres. Una vez creada la definición, la clave no se puede cambiar.
2. **Grupo**: elige el grupo al que pertenece el campo. Es obligatorio.
3. **Label**: el texto que verán las personas usuarias junto al campo. Es opcional y no puede superar los 128 caracteres. Se escribe en el idioma principal; para los demás, consulta [Traducir la etiqueta de una definición](/manual/tools.custom-field-definition#tools.custom-field-definition.traducir-la-etiqueta-de-una-definicion).
4. **Tipo**: decide qué datos admite el campo (consulta [Elegir el tipo de campo](/manual/tools.custom-field-definition#tools.custom-field-definition.elegir-el-tipo-de-campo)). Es obligatorio y no se puede cambiar después de crear la definición.
5. **Decimales**: solo se usa con el tipo **Número**. Indica con cuántos decimales se redondea el valor.
6. **Obligatorio**: actívalo para que sea imprescindible rellenar el campo al guardar el registro. Si lo activas cuando ya existen registros sin ese valor, no se podrán guardar cambios en ellos hasta que alguien lo rellene.
7. **Buscable**: actívalo para que el contenido del campo se tenga en cuenta en el cuadro de búsqueda de la lista de la entidad. Solo tiene sentido con los tipos **Texto**, **Selección** y **Selección múltiple**.
8. **Filtrable**: actívalo para poder filtrar la lista de la entidad por este campo.
9. **Orden**: número que fija la posición del campo dentro de su grupo. Los campos se muestran de menor a mayor; los que no tienen orden van al final, y los empatados se muestran por orden de creación.
10. **Clases**: opcional. Ajusta el ancho del campo en el formulario con clases de estilo, por ejemplo `md:col-span-4`. Déjalo vacío para usar el ancho habitual.

Si la clave ya existe, la pantalla te avisa de que hay un registro con esa clave y no se guarda nada.

La definición aparece en la lista. Para que los campos de su grupo se vean en una entidad, el grupo debe estar asociado a ella (consulta [Grupos](/manual/tools.custom-field-group)).

## Elegir el tipo de campo

El **Tipo** decide qué control verán las personas que rellenen el campo:

| Tipo | Qué se guarda |
| --- | --- |
| **Texto** | Texto libre. |
| **Número** | Un número; se redondea a los **Decimales** indicados. |
| **Fecha** | Una fecha. |
| **Booleano** | Sí o no. |
| **Selección** | Una opción entre las de la definición. |
| **Selección múltiple** | Varias opciones entre las de la definición. |
| **Cifrado** | Un texto que se guarda cifrado y nunca se muestra de nuevo. |

Las opciones de **Selección** y **Selección múltiple** se crean en [Opciones](/manual/tools.custom-field-option), una vez creada la definición.

El tipo se elige al crear la definición. Para usar otro tipo, crea una definición nueva.

## Editar una definición

1. Abre el menú de los tres puntos de la fila y elige **Editar**.
2. Cambia los campos que necesites. **Tipo** aparece desactivado y la **Clave** no admite cambios.
3. Pulsa **Guardar**.

Para el detalle de editar y guardar, consulta [Formularios](/manual/general.03-formularios). Si intentas cambiar la clave, la pantalla te avisa de que es inmutable tras la creación y no guarda el cambio.

## Traducir la etiqueta de una definición

La primera columna de iconos de la lista incluye un icono de idiomas. Si falta la traducción de algún idioma, el icono se muestra en rojo.

1. Pulsa el icono de idiomas de la fila.
2. Elige el idioma: aparece **Nueva** si aún no tiene traducción y **Editar** si ya la tiene.
3. Escribe el **Label** en ese idioma.
4. Pulsa **Crear** o **Guardar**.

En un idioma que no es el principal solo puedes cambiar el **Label**; el resto de campos aparecen desactivados.
