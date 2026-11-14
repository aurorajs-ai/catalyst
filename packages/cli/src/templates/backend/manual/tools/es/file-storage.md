---
route: /tools/file-storage
---

# Almacenamientos de ficheros

Esta pantalla reúne los destinos remotos en los que la plataforma escribe ficheros. Cada almacenamiento tiene su proveedor, su secreto y su estado de conexión. Otras partes de la plataforma lo eligen por su nombre cuando necesitan guardar un fichero: la plataforma solo escribe en él, nunca lee.

## Consultar los almacenamientos

Abre **Almacenamiento** en el menú **Herramientas**. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra, para cada almacenamiento, su **ID de fila**, su **Nombre**, su **Proveedor** y su **Estado**. Si no hay resultados, aparece el mensaje «No se encontraron almacenamientos de ficheros.»

## Crear un almacenamiento

Para abrir el formulario y guardarlo, consulta [Formularios](/manual/general.03-formularios). Estos son los campos de esta pantalla:

1. Pulsa **Nuevo Almacenamiento de ficheros**.
2. Rellena **Nombre**: dile a los demás administradores para qué sirve (por ejemplo, «Archivo de facturas de compra»). Máximo 128 caracteres.
3. Elige el **Proveedor**. Hoy la lista ofrece **SFTP**.
4. Al elegir el proveedor, el campo **Secreto (JSON)** se rellena con una plantilla. Sustituye sus valores por los de tu servidor. Si cambias de idea y quieres volver a la plantilla, pulsa **Recargar plantilla**.
5. Pulsa **Crear**.

El almacenamiento aparece en la lista con el estado **Configurado**.

Ten en cuenta:

- El secreto se comprueba con el formato que exige el proveedor. Si no es válido, la pantalla te avisa de qué falla y no se guarda nada.
- El secreto se guarda cifrado y no vuelve a mostrarse nunca, ni aquí ni en ninguna otra pantalla.
- Las credenciales van siempre dentro del secreto: la plataforma no usa ninguna otra credencial de su entorno.

## Entender los estados

El estado lo mantiene la plataforma; no se puede editar.

| Estado | Significa |
| --- | --- |
| **Configurado** | Hay un secreto guardado válido, pero aún no se ha probado la conexión. |
| **Verificado** | La última prueba de conexión funcionó. |
| **Error de conexión** | La última prueba de conexión falló. |

Solo una prueba de conexión cambia el estado. Si más adelante falla la escritura de un fichero real, el estado no cambia: vuelve a probar la conexión para comprobarlo. Al guardar un secreto nuevo, el estado vuelve a **Configurado**.

## Probar la conexión

La prueba escribe un fichero de prueba en el destino. Puedes lanzarla de dos formas:

1. En la lista, abre el menú de los tres puntos del almacenamiento y elige **Probar conexión**.
2. O bien abre el almacenamiento, o el formulario de uno nuevo, y pulsa **Probar conexión** en su barra de herramientas.

En el formulario, la prueba usa el secreto que has escrito si lo has modificado, y no necesitas guardar antes. Al crear un almacenamiento solo se activa cuando has elegido un proveedor y has escrito el secreto. Si en un almacenamiento existente no tocas el secreto, prueba el que está guardado.

Aparece un aviso con el resultado:

- Si funciona, verás «Se escribió correctamente un fichero de prueba.» y el almacenamiento guardado queda en **Verificado**.
- Si falla, verás «La prueba ha fallado:» seguido del motivo, y el almacenamiento guardado queda en **Error de conexión**.

| Motivo | Significa |
| --- | --- |
| el secreto guardado no es válido | El secreto no tiene el formato del proveedor. |
| se rechazaron las credenciales | El servidor no acepta el usuario o la clave del secreto. |
| la clave del servidor no coincide con la huella guardada | El servidor presenta una clave distinta de la que indica el secreto. |
| no se pudo alcanzar el servidor | No hay conexión con el servidor. |
| no se pudo escribir el fichero de prueba | El servidor responde, pero no permite escribir. |

Probar un secreto que aún no has guardado no crea ni modifica ningún almacenamiento y no cambia ningún estado: solo te dice si funcionaría.

## Editar un almacenamiento y cambiar el secreto

Para abrir el formulario de un almacenamiento existente, consulta [Formularios](/manual/general.03-formularios). Junto al **Proveedor** ves el estado actual.

El campo **Secreto (JSON)** aparece vacío, con el aviso «El secreto guardado nunca se muestra. Déjalo vacío para conservarlo o pega uno nuevo.»

1. Para conservar el secreto, déjalo vacío.
2. Para cambiarlo, pega el secreto nuevo en su campo.
3. Pulsa **Guardar**.

Si cambias el **Proveedor**, el secreto se rellena con la plantilla del nuevo proveedor: sustituye sus valores antes de guardar.

## Eliminar un almacenamiento

Para eliminar un almacenamiento, consulta [Listados](/manual/general.02-listados). Si otra parte de la plataforma lo está usando, la pantalla no permite eliminarlo y te avisa; primero hay que dejar de usarlo allí.
