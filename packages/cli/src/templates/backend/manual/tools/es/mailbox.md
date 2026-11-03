---
route: /tools/mailbox
---

# Buzones

Esta pantalla reúne los buzones de correo con los que la plataforma inicia sesión: para leer el correo que llega (entrada), para enviar correo desde ellos (salida) o para ambas cosas. Cada dirección se configura por separado, con su propio proveedor, su propio secreto y su propio estado.

## Consultar los buzones

Abre **Mailboxes** en el menú de la herramienta. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra, para cada buzón, su **Nombre**, su **Estado**, su **Dirección** de correo, el **Nombre del remitente**, el **Proveedor de entrada**, el **Proveedor de salida** y su **RowId**. Si no hay resultados, aparece el mensaje «No se encontraron buzones.»

La columna **Estado** resume las dos direcciones del buzón: muestra la peor de las dos. Esa columna no se puede ordenar, filtrar ni exportar. Para ver el estado de cada dirección por separado, abre el buzón. Consulta [Entender los estados](/manual/tools.mailbox#tools.mailbox.entender-los-estados).

## Crear un buzón

Para abrir el formulario y guardarlo, consulta [Formularios](/manual/general.03-formularios). Estos son los campos de esta pantalla:

1. Pulsa **Nuevo Buzón**.
2. Rellena **Nombre**: dile a los demás administradores para qué sirve el buzón (por ejemplo, «Facturas de proveedores»). Máximo 128 caracteres.
3. Rellena **Dirección**: la dirección de correo del buzón. Debe ser única, así que no puedes dar de alta dos buzones con la misma dirección. Es la dirección desde la que se envía el correo y el usuario con el que la plataforma se identifica ante el proveedor.
4. Si quieres, rellena **Nombre del remitente**: es el nombre que ven los destinatarios junto a la dirección. Si lo dejas vacío, solo ven la dirección.
5. Para leer correo, elige un **Proveedor de entrada**: **Google**, **IMAP** o **Microsoft 365**.
6. Para enviar correo, elige un **Proveedor de salida**: **Google**, **Microsoft 365** o **SMTP**.
7. Al elegir un proveedor, el campo de secreto de esa dirección se rellena con una plantilla. Sustituye sus valores por los de tu cuenta en **Secreto de entrada (JSON)** o **Secreto de salida (JSON)**. Si cambias de idea y quieres volver a la plantilla, pulsa **Recargar plantilla**.
8. Pulsa **Crear**.

El buzón aparece en la lista. Puedes dejar sin proveedor una de las dos direcciones si el buzón solo se usa para leer o solo para enviar.

Ten en cuenta:

- Cada proveedor exige el secreto con su propio formato. Si el secreto no es válido, la pantalla te avisa de qué campo falla y no se guarda nada.
- Si eliges un proveedor, debes indicar su secreto. Un secreto sin proveedor tampoco se guarda.
- El secreto se guarda cifrado y no vuelve a mostrarse nunca.
- Al guardar, cada dirección con proveedor queda en estado **Configurado**: aún no se ha probado. Prueba la conexión para comprobar que funciona (consulta [Probar la conexión](/manual/tools.mailbox#tools.mailbox.probar-la-conexion)).

## Editar un buzón y cambiar un secreto

Para abrir el formulario de un buzón existente, consulta [Formularios](/manual/general.03-formularios). Al editar, junto a cada proveedor ves el estado actual de esa dirección.

Los campos **Secreto de entrada (JSON)** y **Secreto de salida (JSON)** aparecen vacíos, con el aviso «El secreto guardado nunca se muestra. Déjalo vacío para conservarlo o pega uno nuevo.»

1. Para conservar un secreto, déjalo vacío.
2. Para cambiarlo, pega el secreto nuevo en su campo.
3. Pulsa **Guardar**.

Estas situaciones exigen pegar un secreto nuevo:

| Cambias | Qué debes hacer |
| --- | --- |
| El proveedor de una dirección | Pegar un secreto nuevo en el formato del nuevo proveedor. Si no, no se guarda. |
| La **Dirección** de un buzón cuyo proveedor es **Google** o **Microsoft 365** | Pegar un secreto nuevo en esa dirección. Si no, la pantalla te avisa y no se guarda nada, ni siquiera lo que cambiaste en la otra dirección. |
| La **Dirección** de un buzón cuyo proveedor es **IMAP** o **SMTP** | No hace falta secreto nuevo, pero la dirección vuelve a **Configurado** y debes probarla de nuevo. |

## Entender los estados

Cada dirección del buzón muestra un estado. Lo mantiene la plataforma; no se puede editar.

| Estado | Significa |
| --- | --- |
| **Configurado** | Hay un secreto guardado, pero aún no se ha probado. |
| **Verificado** | La última prueba de conexión funcionó. |
| **Error de conexión** | La última prueba falló, o la lectura de correo detectó que el proveedor rechaza las credenciales. |

Una dirección sin proveedor no muestra estado.

Cuando la lectura de correo detecta credenciales rechazadas, la entrada pasa a **Error de conexión** y la plataforma deja de leer ese buzón. Vuelve a leerlo cuando guardas un secreto nuevo o cuando **Probar entrada** da un resultado correcto.

## Probar la conexión

Puedes comprobar cada dirección por separado. Las pruebas usan lo que está guardado, no lo que estás escribiendo, así que guarda antes los cambios.

1. En la lista, abre el menú de los tres puntos del buzón. También puedes abrir el buzón: en su barra de herramientas están los mismos botones.
2. Elige **Probar entrada** para comprobar que la plataforma puede acceder al buzón.
3. Elige **Probar salida** para comprobar el envío. Se abre un cuadro: escribe en **Destinatario** la dirección que recibirá el correo y pulsa **Enviar prueba**.

La prueba de salida envía un correo de prueba real desde el buzón a la dirección que indiques; usa una dirección tuya o de un compañero.

Cada opción está desactivada si esa dirección no tiene proveedor. Dentro del buzón, también lo están mientras haya cambios sin guardar.

Aparece un aviso con el resultado y el estado de la dirección se actualiza:

- Si funciona, verás «Se accedió correctamente al buzón de entrada.» o «El proveedor aceptó el correo de prueba.», y la dirección queda en **Verificado**.
- Si falla, verás «La prueba ha fallado:» seguido del motivo (por ejemplo, «se rechazaron las credenciales» o «el proveedor no está disponible»), y la dirección queda en **Error de conexión**.
- Si el correo de la plataforma está desactivado, la prueba de salida falla con el motivo «el correo de la plataforma está desactivado» y el estado no cambia. Es un ajuste de la instalación, no del buzón: avisa a quien administre la aplicación.

Todo el correo que se envía a través de un buzón sale con la **Dirección** del buzón como remitente, y con su **Nombre del remitente** si lo tiene.

Para eliminar un buzón, consulta [Listados](/manual/general.02-listados).
