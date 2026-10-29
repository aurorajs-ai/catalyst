---
route: /tools/key-value
---

# Key Values

Esta pantalla guarda los valores de configuración de la aplicación (por ejemplo, un interruptor, un límite o una contraseña de un servicio externo) para cambiarlos sin esperar a una nueva versión.

## Consultar los valores de configuración

1. Abre **Key Values** en el menú de la herramienta.
2. Escribe en el campo **Filtrar por todas las columnas...** para buscar por **Clave** o **Descripción**.
3. Pulsa **Filtros** para acotar la lista por una o varias columnas.
4. Pulsa **Columnas** para mostrar u ocultar columnas, y **Exportar** para descargar la lista.

La lista muestra, para cada valor, su **Clave**, su **Tipo**, su **Valor**, si tiene la **Caché habilitada**, si está **Activo** y su **Descripción**. Si no hay resultados, aparece el mensaje «No se encontraron valores de configuración.»

Los valores de tipo **Secreto** se muestran siempre como puntos. Ese valor no se puede buscar, ordenar ni exportar.

## Crear una clave-valor

1. Pulsa **Nueva Clave-valor**.
2. Escribe la **Clave**. Debe ser única y no superar los 64 caracteres. Para ordenarlas, usa puntos y camelCase, con el formato `área.apartado.nombre` (por ejemplo, `email.smtp.host`).
3. Elige el **Tipo** del valor. El campo **Valor** cambia según el tipo elegido (consulta las secciones siguientes).
4. Escribe el **Valor**.
5. Activa **Caché habilitada** si la aplicación consulta este valor con mucha frecuencia y quieres que responda más rápido.
6. Deja activado **Activo** para que la aplicación use el valor. Si lo desactivas, la aplicación lo ignora, pero se conserva en la lista.
7. Si quieres, explica para qué sirve en **Descripción**.
8. Pulsa **Crear**.

Aparece el aviso «Creada correctamente» y vuelves a la lista, donde está la nueva clave-valor.

<!-- video: crear-una-clave-valor -->

Si la clave ya existe, la pantalla te avisa de que ya hay un registro con esa clave y no se guarda nada.

## Elegir el tipo y escribir el valor

El **Tipo** decide qué control aparece en **Valor**:

| Tipo | Cómo se escribe el valor |
| --- | --- |
| **Texto** | Un campo de texto libre. |
| **Número** | Un campo numérico. |
| **Booleano** | Un interruptor: activado es verdadero, desactivado es falso. |
| **Fecha** | Un selector de fecha. |
| **Hora** | Un selector de hora. |
| **Fecha y hora** | Un selector de fecha y hora. |
| **Objeto (JSON)** | Un cuadro de texto donde introduces JSON válido, por ejemplo `{"activo": true}`. |
| **Array (JSON)** | Un cuadro de texto donde introduces una lista en JSON, por ejemplo `["a", "b"]`. |
| **Secreto** | Un campo con el contenido oculto (consulta la sección siguiente). |

En **Objeto (JSON)** y **Array (JSON)**, si el contenido no es JSON válido aparece el mensaje «JSON no válido — corrige antes de guardar» y no puedes guardar hasta corregirlo.

## Guardar un valor secreto

Usa el tipo **Secreto** para contraseñas, claves de acceso y otros datos sensibles.

1. Elige **Secreto** en **Tipo**.
2. Escribe el **Valor**. Aparece oculto mientras escribes.
3. Pulsa **Mostrar valor** (el icono del ojo) si necesitas comprobar lo que has escrito, y **Ocultar valor** para volver a taparlo.
4. Pulsa **Crear** (o **Guardar**, si estás editando).

El valor se guarda cifrado. En la lista aparece siempre como puntos.

## Editar una clave-valor

1. En la lista, pulsa el menú de la fila (los tres puntos) y elige **Editar**.
2. Cambia los campos que necesites. Puedes cambiar la **Clave**, el **Tipo** y el **Valor**.
3. Pulsa **Guardar**. El botón se activa cuando has cambiado algo y el formulario es válido.

Aparece el aviso «Guardada correctamente» y vuelves a la lista.

Los cambios se aplican en la aplicación al guardar, también si el valor tenía la **Caché habilitada**.

<!-- video: editar-una-clave-valor -->

## Eliminar una clave-valor

1. En la lista, pulsa el menú de la fila (los tres puntos) y elige **Eliminar**.
2. Lee el aviso de confirmación. La acción no se puede deshacer.
3. Pulsa **Eliminar** para confirmar, o **Cancelar** para dejarlo como está.

Aparece el aviso «Eliminada correctamente» y la fila desaparece de la lista.

Antes de eliminar una clave-valor, piensa si otra parte de la aplicación la usa. Si solo quieres que se deje de usar, desactiva **Activo** en lugar de eliminarla.
