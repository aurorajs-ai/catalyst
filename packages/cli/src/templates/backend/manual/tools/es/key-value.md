---
route: /tools/key-value
---

# Key Values

Esta pantalla guarda los valores de configuración de la aplicación (por ejemplo, un interruptor, un límite o una contraseña de un servicio externo) para cambiarlos sin esperar a una nueva versión.

## Consultar los valores de configuración

Abre **Key Values** en el menú de la herramienta. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra, para cada valor, su **Clave**, su **Tipo**, su **Valor**, si tiene la **Caché habilitada**, si está **Activo** y su **Descripción**. Si no hay resultados, aparece el mensaje «No se encontraron valores de configuración.»

Los valores de tipo **Secreto** se muestran siempre como puntos. Ese valor no se puede buscar, ordenar ni exportar.

## Crear una clave-valor

Pulsa **Nueva Clave-valor** y rellena el formulario (el funcionamiento general está en [Formularios](/manual/general.03-formularios)). Estos son los campos de esta pantalla:

1. Escribe la **Clave**. Debe ser única y no superar los 64 caracteres. Para ordenarlas, usa puntos y camelCase, con el formato `área.apartado.nombre` (por ejemplo, `email.smtp.host`).
2. Elige el **Tipo** del valor. El campo **Valor** cambia según el tipo elegido (consulta las secciones siguientes).
3. Escribe el **Valor**.
4. Activa **Caché habilitada** si la aplicación consulta este valor con mucha frecuencia y quieres que responda más rápido.
5. Deja activado **Activo** para que la aplicación use el valor. Si lo desactivas, la aplicación lo ignora, pero se conserva en la lista.
6. Si quieres, explica para qué sirve en **Descripción**.
7. Pulsa **Crear**.

Si la clave ya existe, la pantalla te avisa de que ya hay un registro con esa clave y no se guarda nada.

Para ver el proceso completo de crear, editar y eliminar, mira el vídeo de [Listados](/manual/general.02-listados).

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

## Editar o eliminar una clave-valor

Edita una clave-valor desde el menú de su fila, como se explica en [Listados](/manual/general.02-listados). Puedes cambiar la **Clave**, el **Tipo** y el **Valor**. Los cambios se aplican en la aplicación al guardar, también si el valor tenía la **Caché habilitada**.

Antes de eliminar una clave-valor, piensa si otra parte de la aplicación la usa. Si solo quieres que se deje de usar, desactiva **Activo** en lugar de eliminarla.
