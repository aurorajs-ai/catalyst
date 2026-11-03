---
route: /o-auth/client
---

# Clientes

Un cliente describe cómo obtiene acceso una aplicación: con qué tipo de concesión, a qué dirección vuelve el usuario tras iniciar sesión y qué aplicaciones lo usan. La usan las personas que administran el acceso por OAuth.

Esta pantalla sigue el funcionamiento común de las listas y los formularios: consulta [Listados](/manual/general.02-listados) y [Formularios](/manual/general.03-formularios).

## Crear un cliente

Antes de crear un cliente, crea la aplicación a la que servirá: consulta [Registrar una aplicación con su cliente](/manual/o-auth.application#o-auth.application.registrar-una-aplicacion-con-su-cliente).

1. Pulsa **Nuevo Cliente**.
2. Elige el **Tipo de concesión** (obligatorio). Consulta la tabla de la sección siguiente.
3. En **Aplicaciones**, elige las aplicaciones que usarán este cliente.
4. Escribe el **Nombre** (obligatorio, hasta 128 caracteres).
5. Si el tipo es **Código de autorización**, escribe en **Redirigir** la dirección a la que vuelve el usuario tras iniciar sesión: una dirección completa que empiece por `http://` o `https://`, sin `#`, por ejemplo `https://miapp.example.com/callback`. Debe coincidir exactamente con la que usa la aplicación; si no coincide, el inicio de sesión se rechaza.
6. Deja **Activo** activado para que el cliente se pueda usar.
7. Pulsa **Crear**.

El cliente aparece en la lista, con sus aplicaciones en la columna **Aplicaciones**.

## Tipos de concesión

| Tipo | Para qué sirve |
| --- | --- |
| **Código de autorización** | Una persona inicia sesión en una aplicación y esta recibe acceso en su nombre. Es el que usa el propio panel. |
| **Credenciales de cliente** | Un servicio se conecta de máquina a máquina, sin que intervenga una persona. Actúa como la cuenta de servicio del cliente; el cliente debe tener una única cuenta de servicio activa, o la petición se rechaza (consulta [Cuentas](/manual/iam.account)). |
| **Token de actualización** | Permite renovar el acceso sin volver a pedir las credenciales. |

## Activar o desactivar un cliente

Un cliente con **Activo** desactivado se trata como si no existiera: ninguna aplicación puede usarlo para iniciar sesión ni para pedir acceso. Desactívalo para suspender una conexión sin borrarla.

## Campos que hoy no tienen efecto

- **URL de Autenticación**, **Opciones de Scope**, **Duración Access Token** y **Duración Refresh Token** se guardan, pero hoy no cambian el comportamiento del inicio de sesión. La duración real de los accesos la fija la configuración de la plataforma, no estos campos. Puedes dejarlos vacíos.
- **Maestro** marca el cliente como uno de los que vienen de serie con el sistema y no concede permisos adicionales. No elimines los clientes maestros de serie: el inicio de sesión del propio panel depende de ellos.

## Ver los clientes por tipo de concesión en el dashboard

El widget **Clientes por tipo de concesión** dibuja un gráfico de barras con el número de clientes de cada tipo. Se añade al dashboard como cualquier otro widget, desde la pestaña **Gráficas**, y solo aparece en el catálogo si tu cuenta puede consultar los clientes. Para añadirlo, consulta [Añadir un widget](/manual/dashboard.layout#dashboard.layout.anadir-un-widget).

## Editar o eliminar un cliente

Usa el menú de tres puntos de la fila: consulta [Actuar sobre una fila](/manual/general.02-listados#general.02-listados.actuar-sobre-una-fila) y [Eliminar una fila](/manual/general.02-listados#general.02-listados.eliminar-una-fila).
