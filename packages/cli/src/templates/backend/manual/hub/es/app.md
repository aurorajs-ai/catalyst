---
route: /hub/app
---

# Aplicaciones

Esta pantalla mantiene el catálogo de aplicaciones satélite: las demás aplicaciones del ecosistema que inician sesión a través de esta. Registrar una aplicación aquí la hace visible en el [Launchpad](/manual/hub.launchpad) y le entrega las credenciales para iniciar sesión. La usa quien administra las aplicaciones del ecosistema.

La aplicación satélite ya tiene que existir: aquí solo se registra y se le entregan sus credenciales, no se instala ni se despliega nada.

## Consultar las aplicaciones

Abre **Aplicaciones** en el menú **HUB**. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra, para cada aplicación, su **ID de fila**, **Código**, **Nombre**, **Descripción**, **URL**, **Icono**, **Color** y si está **Activo**. Si no hay resultados, aparece «No se encontraron aplicaciones».

## Registrar una aplicación

<!-- process: register-app -->

1. Pulsa **Nuevo Aplicación**.
2. Escribe el **Código**: el identificador de la aplicación, de hasta 64 caracteres. Solo admite letras minúsculas, números y guiones (por ejemplo, `facturacion`). No se puede cambiar después.
3. Escribe el **Nombre** que verán las personas en el Launchpad (hasta 128 caracteres).
4. Si quieres, escribe una **Descripción**.
5. Escribe la **URL** de la aplicación, con `https://` o `http://` (por ejemplo, `https://facturacion.ejemplo.com`).
6. Si quieres, escribe el **Icono** (la dirección de una imagen, por ejemplo `https://ejemplo.com/logo.svg`) y elige un **Color** para su tarjeta.
7. Escribe la **URI de redirección**: la dirección a la que la aplicación recibe a la persona tras iniciar sesión (por ejemplo, `https://tu-app.ejemplo.com/auth/callback`). Debe ser una URL absoluta, sin fragmento.
8. Deja **Activo** activado para que la aplicación se muestre en el Launchpad.
9. Pulsa **Crear**.

Aparece «Creado correctamente» y se abre la ventana **Aplicación registrada**, con las credenciales de la aplicación listas para pegar en su archivo `.env`.

1. Pulsa **Copiar bloque .env** y pega el contenido en la configuración de la aplicación satélite.
2. Pulsa **He copiado las credenciales**.

El secreto se muestra una sola vez y no se puede recuperar después: si cierras la ventana sin copiarlo, tendrás que eliminar la aplicación y registrarla de nuevo. Si el **Código** ya está en uso, la pantalla avisa y no se registra nada.

Al registrar la aplicación, el rol de administrador recibe acceso a ella. Para que otras personas la vean en el Launchpad, su rol debe incluir el acceso a esa aplicación (consulta [Roles](/manual/iam.role)); quien ya tenía la sesión abierta puede necesitar volver a iniciarla. Después, [abre la aplicación desde el Launchpad](/manual/hub.launchpad#hub.launchpad.abrir-una-aplicacion).

## Editar una aplicación

1. En la fila de la aplicación, pulsa **Abrir menú** y **Editar**.
2. Cambia el **Nombre**, la **Descripción**, la **URL**, el **Icono**, el **Color** o **Activo**. El **Código** aparece bloqueado y no se puede modificar.
3. Pulsa **Guardar**.

Aparece «Actualizado correctamente». Una aplicación desactivada deja de mostrarse en el Launchpad y sus usuarios ya no pueden iniciar sesión en ella hasta que la reactives, pero sigue en esta lista. La **URI de redirección** solo se pide al registrar.

## Eliminar una aplicación

1. En la fila de la aplicación, pulsa **Abrir menú** y **Eliminar**.
2. Lee el aviso: eliminarla revoca de forma inmediata e irreversible sus credenciales y el acceso desde esa aplicación; ninguna sesión activa de la aplicación podrá renovarse.
3. Confirma con **Eliminar**.

Aparece «Eliminado correctamente» y la aplicación desaparece de la lista y del Launchpad. Su **Código** queda libre para registrar otra aplicación con el mismo código.
