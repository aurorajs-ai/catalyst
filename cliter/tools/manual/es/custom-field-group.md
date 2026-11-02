---
route: /tools/custom-field-group
---

# Grupos de campos personalizados

Un grupo reúne los campos personalizados que se muestran juntos en el formulario de una entidad (por ejemplo, las etiquetas). Esta pantalla sirve para crear los grupos, ordenarlos y decidir en qué entidades aparecen. Los campos personalizados permiten añadir datos propios a una entidad sin esperar a una nueva versión de la aplicación.

## Consultar los grupos

Abre **Grupos** dentro de **Campos** en el menú de la herramienta. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra, para cada grupo, su **ID de fila**, su **Código**, su **Label** en el idioma que estás usando, su **Orden**, su **Icono**, si es una **Pestaña**, sus **Clases de cabecera** y sus **Entidades asociadas**. Si no hay resultados, aparece el mensaje «No se encontraron grupos de campos personalizados.»

## Crear un grupo

Para abrir el formulario, rellenarlo y guardarlo, consulta [Formularios](/manual/general.03-formularios). Pulsa **Nuevo Grupo** y rellena estos campos:

1. **Código**: obligatorio y único, hasta 64 caracteres. Identifica el grupo; puedes cambiarlo más adelante. Si el grupo no tiene **Label** en tu idioma, se muestra el código en su lugar.
2. **Label**: el título del grupo, hasta 128 caracteres. Es opcional y se escribe en el idioma principal; para los demás, consulta [Traducir la etiqueta de un grupo](#tools.custom-field-group.traducir-la-etiqueta-de-un-grupo).
3. **Orden**: número que fija la posición del grupo entre los demás. Se muestran de menor a mayor; los grupos sin orden van al final y los empatados se muestran por orden de creación.
4. **Icono**: opcional. Dirección web (URL) de una imagen que se muestra junto al título del grupo. Sin imagen, solo se muestra el título.
5. **Pestaña**: actívalo para que el grupo tenga su propia pestaña en el formulario. Desactivado, el grupo se muestra como una sección. Consulta [Elegir cómo se muestra un grupo](#tools.custom-field-group.elegir-como-se-muestra-un-grupo).
6. **Clases de cabecera**: opcional, hasta 510 caracteres. Clases de estilo que se añaden a la cabecera de la sección del grupo. Déjalo vacío para usar el estilo habitual.
7. **Entidades asociadas**: elige las entidades en cuyo formulario aparecerá el grupo. Solo se ofrecen las [entidades activas](/manual/tools.custom-field-entity#tools.custom-field-entity.activar-o-desactivar-una-entidad).

Un grupo sin **Entidades asociadas** no aparece en ninguna entidad. Si el **Código** ya existe, la pantalla avisa de que hay un registro con ese valor y no se guarda nada.

El grupo aparece en la lista. Aún no muestra ningún campo: los campos se crean en [Definiciones](/manual/tools.custom-field-definition#tools.custom-field-definition.crear-una-definicion).

## Elegir cómo se muestra un grupo

| Opción | Dónde aparece el grupo en el formulario de la entidad |
| --- | --- |
| **Pestaña** activada | En su propia pestaña, después de las pestañas propias del formulario. Si hay varios grupos con pestaña, siguen el orden de **Orden**. |
| **Pestaña** desactivada | Como una sección en la primera pestaña, debajo de los campos habituales de la entidad. |

Si el formulario se abre en una ventana emergente, no hay pestañas: todos los grupos se muestran como secciones, aunque tengan **Pestaña** activada.

**Clases de cabecera** solo afecta a los grupos que se muestran como sección: una pestaña no usa esa cabecera.

## Editar un grupo

1. En la fila del grupo, abre el menú de los tres puntos y elige **Editar**.
2. Cambia los campos que necesites.
3. Pulsa **Guardar**.

El cambio se ve en el formulario de las entidades asociadas la próxima vez que se abra. Para el resto de pasos del formulario, consulta [Formularios](/manual/general.03-formularios).

## Traducir la etiqueta de un grupo

La **Label** del grupo se puede escribir en cada idioma de la aplicación.

1. En la fila del grupo, pulsa el icono de idiomas.
2. Elige el idioma: aparece **Nuevo** si aún no tiene traducción y **Editar** si ya la tiene. Los idiomas sin traducción se marcan en rojo.
3. Escribe la **Label** en ese idioma. El resto de campos están desactivados: solo se traduce la etiqueta.
4. Pulsa **Crear** o **Guardar**.

Para quitar una traducción, abre su formulario y pulsa **Borrar traducción**.

## Eliminar un grupo

Para eliminar un grupo, consulta [Listados](/manual/general.02-listados).

## Dar de alta un campo personalizado de principio a fin

<!-- process: set-up-custom-field -->

Este es el proceso completo, desde crear el grupo hasta ver el campo en el formulario de una entidad. Cada paso se hace en una pantalla distinta del menú **Campos**.

1. **Comprueba que la entidad está disponible.** En **Entidades**, la entidad debe estar **Activa**; si no, no se podrá elegir en el grupo. Consulta [Activar o desactivar una entidad](/manual/tools.custom-field-entity#tools.custom-field-entity.activar-o-desactivar-una-entidad).
2. **Crea el grupo** en esta pantalla, como se explica en [Crear un grupo](#tools.custom-field-group.crear-un-grupo). Elige la entidad en **Entidades asociadas** y decide si el grupo lleva **Pestaña**.
3. **Crea el campo** en **Definiciones**, eligiendo este grupo en **Grupo**. Consulta [Crear una definición](/manual/tools.custom-field-definition#tools.custom-field-definition.crear-una-definicion). El **Tipo** no se puede cambiar después.
4. **Crea las opciones**, solo si el campo es de tipo **Selección** o **Selección múltiple**. Se hace en [Opciones](/manual/tools.custom-field-option).
5. **Abre el formulario de la entidad.** El grupo aparece en su pestaña o como sección, con sus campos de menor a mayor **Orden**.

Si activas **Obligatorio** en un campo, no se puede guardar la entidad sin rellenarlo; los registros que ya existían sin ese valor tampoco se podrán guardar hasta que alguien lo rellene.

Un grupo puede asociarse a varias entidades: sus campos se definen una sola vez y aparecen en todas.
