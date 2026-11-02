---
route: /o-auth/application
---

# Aplicaciones

Una aplicación es un programa o servicio que inicia sesión o pide acceso a través de OAuth: por ejemplo el propio panel o un servicio que se conecta de máquina a máquina. Aquí se registra cada una y se decide cómo se identifica. La usan las personas que administran el acceso por OAuth.

Esta pantalla sigue el funcionamiento común de las listas y los formularios: consulta [Listados](/manual/general.02-listados) y [Formularios](/manual/general.03-formularios).

## Crear una aplicación

1. Pulsa **Nueva Application**.
2. Escribe el **Código** (obligatorio, hasta 64 caracteres). Es el identificador público de la aplicación y no puede repetirse. Se recomienda minúsculas y guiones, por ejemplo `mi-aplicacion`.
3. Escribe el **Nombre** (obligatorio, hasta 128 caracteres).
4. Elige el **Método de autenticación del endpoint de token** (obligatorio). Consulta la tabla de la sección siguiente.
5. Si elegiste **Secreto de cliente (HTTP Basic)**, escribe un **Secreto** o pulsa **Generar contraseña** para que la pantalla proponga uno. Anótalo en ese momento: después no se vuelve a mostrar.
6. Activa **Maestro** solo si se trata de un registro maestro del sistema (consulta más abajo).
7. Pulsa **Crear**.

La aplicación aparece en la lista. La columna **Clients** muestra los clientes vinculados; una aplicación recién creada no tiene ninguno hasta que se vincula desde la pantalla de [Clientes](/manual/o-auth.client).

Si eliges **Secreto de cliente (HTTP Basic)** y no hay secreto, la pantalla avisa de que una aplicación confidencial requiere un secreto: introduce uno o cambia el método a **Ninguno (cliente público)**.

## Registrar una aplicación con su cliente

<!-- process: register-application -->

Para que una aplicación pueda iniciar sesión o pedir acceso, hay que registrarla y vincularla a un cliente, que define cómo lo hace (el tipo de concesión y la dirección de retorno).

1. En esta pantalla, crea la aplicación: consulta [Crear una aplicación](/manual/o-auth.application#o-auth.application.crear-una-aplicacion).
2. En la pantalla de clientes, crea el cliente y elige la aplicación en **Aplicaciones**: consulta [Crear un cliente](/manual/o-auth.client#o-auth.client.crear-un-cliente).
3. Comprueba que el cliente está **Activo**: un cliente inactivo se trata como si no existiera.
4. Vuelve a esta lista: la columna **Clients** muestra ahora el cliente vinculado.

Desde ese momento la aplicación se puede usar con la dirección de retorno y el tipo de concesión del cliente.

## Método de autenticación

| Opción | Cuándo usarla |
| --- | --- |
| **Ninguno (cliente público)** | La aplicación no puede guardar un secreto, como una aplicación web que se ejecuta en el navegador. Se identifica solo con su código y no tiene secreto. |
| **Secreto de cliente (HTTP Basic)** | La aplicación corre en un servidor y puede guardar un secreto. Se identifica con su código y su secreto. |

La aplicación solo puede identificarse con el método que declaras aquí: si presenta el otro, o un secreto incorrecto, se rechaza. El secreto nunca se muestra después de guardarlo, y al editar una aplicación el campo **Secreto** no aparece.

## Qué significa Maestro

**Maestro** marca el registro como uno de los que vienen de serie con el sistema, como la aplicación **Aurora**. Activarlo no concede permisos adicionales. No elimines los registros maestros de serie: el inicio de sesión del propio panel depende de ellos.

## Editar o eliminar una aplicación

Usa el menú de tres puntos de la fila: consulta [Actuar sobre una fila](/manual/general.02-listados#general.02-listados.actuar-sobre-una-fila) y [Eliminar una fila](/manual/general.02-listados#general.02-listados.eliminar-una-fila). Elimina una aplicación solo cuando ya no se use.
