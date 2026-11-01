---
route: /tools/key-value
---

# Valores de configuración

Esta pantalla guarda los valores de configuración de la aplicación (un interruptor, un límite, una contraseña de un servicio externo) para cambiarlos sin esperar a una nueva versión. La usa quien administra la aplicación.

## Consultar los valores de configuración

Abre **Clave-Valor** en el menú **Herramientas**. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra, para cada valor, su **ID de fila**, **Clave**, **Tipo**, **Valor**, si tiene la **Caché habilitada**, si está **Activo** y su **Descripción**. Si no hay resultados, aparece «No se encontraron valores de configuración.»

Dos particularidades de la columna **Valor**:

- Los valores de tipo **Secreto** se muestran siempre como puntos.
- No se puede buscar, ordenar ni exportar por **Valor**; sí puedes filtrar por esa columna.

## Crear una clave-valor

1. Pulsa **Nueva Clave-valor**.
2. Escribe la **Clave**. Debe ser única y no superar los 64 caracteres. Para mantenerlas ordenadas, usa puntos y camelCase con el formato `área.apartado.nombre` (por ejemplo, `email.smtp.host`).
3. Elige el **Tipo**. Decide qué control aparece en **Valor** (consulta la sección siguiente).
4. Escribe el **Valor**.
5. Activa **Caché habilitada** si la aplicación consulta este valor con mucha frecuencia y quieres que responda más rápido.
6. Deja **Activo** activado para que la aplicación use el valor. Si lo desactivas, la aplicación lo ignora, pero se conserva en la lista.
7. Si quieres, explica para qué sirve en **Descripción**.
8. Pulsa **Crear**.

La clave-valor aparece en la lista. Si la clave ya existe, la pantalla avisa y no se guarda nada. El resto del comportamiento del formulario está en [Formularios](/manual/general.03-formularios).

## Elegir el tipo y escribir el valor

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

En **Objeto (JSON)** y **Array (JSON)**, si el contenido no es JSON válido aparece «JSON no válido — corrige antes de guardar» y no puedes guardar hasta corregirlo.

## Guardar un valor secreto

Usa el tipo **Secreto** para contraseñas, claves de acceso y otros datos sensibles.

1. Elige **Secreto** en **Tipo**.
2. Escribe el **Valor**. Aparece oculto mientras escribes.
3. Pulsa **Mostrar valor** (el icono del ojo) para comprobar lo que has escrito, y **Ocultar valor** para taparlo de nuevo.
4. Pulsa **Crear**.

En la lista, el valor aparece siempre como puntos.

## Editar una clave-valor

1. En la fila, abre el menú de los tres puntos y elige **Editar**.
2. Cambia **Clave**, **Tipo**, **Valor** o cualquier otro campo.
3. Pulsa **Guardar**.

Los cambios se aplican en la aplicación al guardar, también si el valor tenía la **Caché habilitada**.

Con un valor **Secreto**, la pantalla nunca muestra el valor guardado. Si dejas **Valor** vacío, aparece «Déjalo vacío para conservar el secreto actual.» y se conserva el secreto. Si cambias el **Tipo** a **Secreto**, o de **Secreto** a otro tipo, debes escribir un valor nuevo.

## Eliminar una clave-valor

Elimínala desde el menú de su fila, como se explica en [Listados](/manual/general.02-listados). Antes de hacerlo, piensa si otra parte de la aplicación usa esa clave. Si solo quieres que se deje de usar, desactiva **Activo** en lugar de eliminarla.
