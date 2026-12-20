---
route: /iam/account
---

# Cuentas

Una cuenta es lo que permite a una persona o a un sistema entrar en la aplicación. Esta pantalla la usan los administradores para crear cuentas, decidir qué roles y tenants tiene cada una y mantenerlas al día.

## Consultar las cuentas

Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra, para cada cuenta, sus **Tenants**, **Etiquetas** y **Scopes** (con el número de elementos; pasa el cursor para ver sus nombres), **Email**, **Nombre**, **Apellidos**, **Código**, **Username**, si está **Activo**, su **Tipo** y **Gestionado por**. Si no hay resultados, aparece el mensaje «No se encontraron cuentas.»

## Crear una cuenta

Para abrir el formulario y guardarlo, consulta [Formularios](/manual/general.03-formularios). Estos son los pasos propios de esta pantalla:

1. Pulsa **Nueva Cuenta**.
2. Elige el **Tipo**: **Usuario** para una persona, **Servicio** para una integración o un sistema automático. El tipo no se puede cambiar después: si te equivocas, elimina la cuenta y crea otra.
3. Si la pantalla muestra **Cliente**, elige el cliente de acceso. Solo aparece cuando hay más de uno posible para ese tipo; si hay uno solo, se elige solo.
4. Rellena **Email** y, si quieres, **Código**. El email no puede coincidir con el de otra cuenta; la pantalla lo avisa al salir del campo.
5. Rellena **Username**. Tampoco puede coincidir con el de otra cuenta.
6. Si la cuenta es de tipo **Usuario**, rellena en la sección **Usuario** el **Nombre** y los **Apellidos**, y elige su **Idioma** si lo necesita.
7. En una cuenta de tipo **Usuario**, escribe la **Contraseña** y repítela en **Repetir contraseña**. Pulsa **Generar contraseña** si prefieres que la aplicación proponga una; se copia también en el campo de repetición. El indicador de fuerza te muestra qué reglas cumple: al menos 8 caracteres, un número, un carácter especial, una minúscula y una mayúscula.
8. Pulsa **Crear**.

La cuenta aparece en la lista, activa por defecto.

Estos campos aparecen solo cuando tienen sentido:

| Campo | Cuándo aparece |
| --- | --- |
| **Tenants** y **Añadir tenants hijos** | Cuando existe más de un tenant. Hay que elegir al menos uno; si solo existe uno, se asigna solo. Con **Añadir tenants hijos** activado, la cuenta también incluye los tenants que cuelguen de los elegidos, incluidos los que se creen más adelante. |
| **Roles** | Cuando existe algún rol. |
| **Etiquetas** | Cuando existe alguna etiqueta. |
| **Scopes** | Cuando el cliente elegido ofrece alguno. |
| **Usuario** (nombre, apellidos, idioma, contraseña) | Solo en cuentas de tipo **Usuario**. |

## Dar acceso a una persona a la aplicación

<!-- process: grant-access -->

Para que una persona pueda entrar en la aplicación y ver lo que le corresponde, hay que prepararle un rol, crearle una cuenta y decidir a qué tenants pertenece.

1. Comprueba si ya existe un rol con los permisos que necesita esa persona. Si no existe, créalo y asígnale sus permisos: consulta [Asignar permisos a un rol](/manual/iam.role#iam.role.asignar-permisos-a-un-rol).
2. Comprueba que existe el tenant al que debe pertenecer la persona. Si no existe, créalo: consulta [Crear un tenant](/manual/iam.tenant#iam.tenant.crear-un-tenant).
3. En esta pantalla, pulsa **Nueva Cuenta** y elige el tipo **Usuario**.
4. Rellena **Email**, **Username**, **Nombre** y **Apellidos**.
5. En **Roles**, elige el rol o los roles preparados en el paso 1.
6. En **Tenants**, elige los tenants de la persona (consulta la tabla de la sección anterior para saber cuándo aparece este campo).
7. Escribe una **Contraseña** y repítela en **Repetir contraseña**.
8. Deja activado **Activo** y pulsa **Crear**.
9. Comunica a la persona su email o username y su contraseña. La aplicación no le envía ningún aviso al crear la cuenta.

La persona inicia sesión con esas credenciales y ve las opciones que sus roles le permiten. Para cambiar su acceso más adelante, consulta [Cambiar los roles y los tenants de una cuenta](/manual/iam.account#iam.account.cambiar-los-roles-y-los-tenants-de-una-cuenta).

## Cambiar los roles y los tenants de una cuenta

1. En la fila de la cuenta, abre el menú de los tres puntos y elige **Editar**.
2. Añade o quita elementos en **Roles** y en **Tenants**; activa o desactiva **Añadir tenants hijos** si hace falta.
3. Pulsa **Guardar**.

Los cambios de roles se aplican a los permisos de la persona la próxima vez que inicie sesión o renueve su sesión. Para guardar roles nuevos, tu propia cuenta debe tener los permisos que esos roles conceden; y para dar un tenant (o activar **Añadir tenants hijos**), tu cuenta debe tener ese tenant y todos los que cuelgan de él. Si no es así, la pantalla rechaza el cambio y te avisa.

Una cuenta con permisos de administración total solo puede modificarla o eliminarla otra cuenta con esos mismos permisos.

## Desactivar una cuenta

1. Abre la cuenta con **Editar**.
2. Desactiva el interruptor **Activo**.
3. Pulsa **Guardar**.

La cuenta deja de poder entrar y sus sesiones abiertas se cierran. Lo mismo ocurre cuando cambias la contraseña de una cuenta: la persona tiene que iniciar sesión de nuevo.

## Cambiar la contraseña de una cuenta

1. Abre la cuenta de tipo **Usuario** con **Editar**.
2. Escribe la nueva **Contraseña** y repítela en **Repetir contraseña**. Si la dejas vacía, la contraseña no cambia.
3. Pulsa **Guardar**.

Todas las sesiones abiertas de esa cuenta se cierran.

## Restablecer la verificación en dos pasos

Si una persona pierde el acceso a su verificación en dos pasos, puedes quitársela para que la configure de nuevo. Solo ven este botón las cuentas de administración con permiso para ello.

1. Abre con **Editar** la cuenta de tipo **Usuario**.
2. En la sección **2FA**, comprueba que **Verificación en dos pasos** figura como **Activada**.
3. Pulsa **Restablecer 2FA**.
4. Lee el aviso y pulsa **Restablecer**, o **Cancelar** para dejarlo como está.

Aparece el aviso «Verificación en dos pasos restablecida» y el estado pasa a **No activada**. La persona tendrá que configurarla de nuevo. Sus sesiones abiertas se mantienen.

## Suplantar una cuenta

Suplantar permite entrar en la aplicación como si fueras otra cuenta, por ejemplo para comprobar qué ve esa persona.

1. En la fila de la cuenta, abre el menú de los tres puntos y elige **Suplantar**.

Pasas a trabajar con esa cuenta. La opción solo aparece si tu cuenta tiene permiso para suplantar; no aparece en tu propia fila ni mientras ya estás suplantando.

## Cuentas gestionadas por otro módulo

Cuando la columna **Gestionado por** muestra un valor, la cuenta la mantiene otro módulo de la aplicación. En su menú de fila solo aparece **Ver** (en lugar de **Editar** y **Eliminar**), y el formulario se abre en solo lectura con el aviso «Registro gestionado». Para modificarla o eliminarla, hazlo desde el módulo que la gestiona. Pulsa **Volver** para regresar a la lista.

## Eliminar una cuenta

Consulta [Eliminar una fila](/manual/general.02-listados#general.02-listados.eliminar-una-fila). Elimina una cuenta solo si ya no hace falta; para impedir que una persona entre sin borrar su cuenta, [desactívala](/manual/iam.account#iam.account.desactivar-una-cuenta).

Una cuenta que tiene un usuario no se puede eliminar directamente: la aplicación lo rechaza con el aviso «La cuenta todavía tiene un usuario. Borra primero el usuario.» y no cambia nada. Primero [borra el usuario](/manual/iam.account#iam.account.borrar-el-usuario-de-una-cuenta) y después elimina la cuenta. Una cuenta sin usuario se elimina directamente.

## Borrar el usuario de una cuenta

Borra el usuario cuando la persona ya no debe entrar con su contraseña pero la cuenta debe conservarse.

1. En la lista de cuentas, abre el menú de la fila y elige **Borrar usuario**.
2. Confirma en el diálogo.

Se borran los datos personales y la contraseña del usuario, y se cierran todas las sesiones de la cuenta. La cuenta se conserva tal cual: sigue activa o inactiva como estaba, con su tipo, sus roles y sus tenants. Una cuenta sin usuario no puede iniciar sesión con contraseña.

La opción **Borrar usuario** solo aparece en las filas que tienen usuario, si tu cuenta tiene permiso para ello y si la cuenta no la gestiona otro módulo. Igual que al eliminar una cuenta, una cuenta con permisos de administración completos solo puede ser tratada por otra cuenta con esos mismos permisos.
