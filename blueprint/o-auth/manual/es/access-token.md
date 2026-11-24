---
route: /o-auth/access-token
---

# Access Tokens

Cada vez que una persona o un servicio inicia sesión a través de OAuth se registra un acceso. Esta pantalla muestra esos registros, para saber quién tiene un acceso vigente y cortarlo si hace falta. Es una pantalla de consulta: los accesos los crea el sistema y no se editan.

Esta pantalla sigue el funcionamiento común de las listas: consulta [Listados](/manual/general.02-listados).

## Consultar los accesos

La lista muestra una fila por acceso, con estas columnas:

| Columna | Qué indica |
| --- | --- |
| **Row Id** | Número correlativo del acceso. |
| **Client** | Cliente con el que se emitió. |
| **Revocado** | Una marca de verificación indica que el acceso ya está revocado; un guion, que sigue vigente. |
| **Finaliza en** | Cuándo caduca el acceso. |
| **Refresh Token** | Identificador del refresh token asociado, si lo hay. Consulta [Refresh Tokens](/manual/o-auth.refresh-token). |

Un acceso aparece como revocado cuando la aplicación lo revoca, o cuando se desactiva la cuenta de la persona o se cambia su contraseña. Los accesos caducados se eliminan solos pasado un tiempo.

## Cortar un acceso

1. En la fila del acceso, abre el menú de tres puntos y elige **Eliminar**.
2. Confirma en el cuadro de confirmación.

El acceso deja de valer en la siguiente petición que haga. Esta acción no se puede deshacer; la persona puede volver a iniciar sesión si su cuenta sigue activa. Para cortar todos los accesos de una persona, desactiva su cuenta: consulta [Cuentas](/manual/iam.account).

## Ver los accesos en el dashboard

Dos widgets muestran estos datos y se añaden como cualquier otro widget (consulta [Añadir un widget](/manual/dashboard.layout#dashboard.layout.anadir-un-widget)). Solo aparecen en el catálogo si tu cuenta puede consultar los accesos.

- **Tokens de acceso emitidos** (pestaña **KPIs**): el número de accesos registrados.
- **Tokens de acceso recientes** (pestaña **Tablas**): los últimos 10 accesos con su estado y caducidad. El widget enlaza con esta pantalla.
