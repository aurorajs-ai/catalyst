---
route: /iam/role
---

# Roles

Un rol agrupa permisos en un conjunto reutilizable que después se da a las cuentas. Aquí se crean los roles, se eligen sus permisos y se decide cómo empieza la sesión de quien los tiene. Para dar acceso a una persona, consulta [Cuentas](/manual/iam.account).

La lista y los formularios funcionan como en el resto de la aplicación: consulta [Listados](/manual/general.02-listados) y [Formularios](/manual/general.03-formularios).

## Crear un rol

1. Pulsa **Nuevo Rol**.
2. Escribe el **Nombre** del rol (obligatorio, hasta 128 caracteres).
3. Si quieres, rellena **Code** con un código corto del rol (hasta 64 caracteres).
4. Pulsa **Crear**.

El rol aparece en la lista, sin permisos. Para darle permisos, edítalo: consulta [Asignar permisos a un rol](/manual/iam.role#iam.role.asignar-permisos-a-un-rol).

| Campo | Qué es |
| --- | --- |
| **Nombre** | Nombre del rol. Obligatorio. |
| **Code** | Código opcional y único del rol. |
| **Redirección predeterminada** | Pantalla a la que van al iniciar sesión quienes tienen el rol. |
| **Navegación vertical oculta** | Pide que la barra lateral arranque plegada. |
| **Es maestro** | Marca el rol como maestro (rol propio del sistema). |

La lista muestra además el **Id de fila**, un número correlativo que asigna la aplicación.

## Asignar permisos a un rol

Solo se puede hacer con el rol ya creado: al editarlo, el formulario muestra debajo la sección **Permisos**.

1. Abre el rol con **Editar**.
2. En la sección **Permisos**, pulsa **Vincular**.
3. En la ventana **Permisos**, busca los permisos que quieres y márcalos.
4. Confirma con **Vincular**.

Los permisos aparecen en la sección **Permisos** del rol.

Para quitar permisos, pulsa **Desvincular** en la fila de un permiso, o marca varios y pulsa **Desvincular seleccionados**.

- Los permisos que vinculas o desvinculas no se aplican en la sesión actual: quien tenga el rol debe cerrar sesión y volver a entrar para verlos.
- Solo puedes dar a un rol los permisos que tú mismo tienes. Si intentas añadir uno que no tienes, la aplicación rechaza el cambio, salvo que dispongas del permiso de administración total.

## Copiar los permisos de un rol a otro

Sirve para crear un rol nuevo con los mismos permisos que otro.

1. En la fila del rol de origen, abre el menú de los tres puntos y elige **Copiar permisos**.
2. Aparece el aviso con el número de permisos copiados al portapapeles.
3. En la fila del rol de destino, abre el menú y elige **Importar permisos**.
4. Lee la confirmación: los permisos actuales del rol de destino se sustituyen por los copiados. Pulsa **Importar permisos** para continuar o **Cancelar** para dejarlo como está.

La aplicación indica cuántos permisos se han añadido y cuántos eliminados. Si alguno de los permisos copiados no existe en este entorno, se omite y el aviso lo cuenta.

- Un rol sin permisos no se puede copiar.
- Si el portapapeles no contiene permisos copiados desde un rol, la aplicación avisa y no cambia nada.

## Elegir cómo empieza la sesión de un rol

Dos campos del formulario del rol cambian lo que ve la persona al iniciar sesión.

1. Abre el formulario del rol con **Nuevo Rol** o **Editar**.
2. En **Redirección predeterminada**, escribe la ruta de la pantalla a la que debe llegar, por ejemplo `/iam/account`.
3. Activa **Navegación vertical oculta** si la barra lateral debe empezar plegada.
4. Pulsa **Crear** o **Guardar**.

- La redirección solo se aplica al iniciar sesión. Debe ser una ruta de la propia aplicación, que empieza por `/`; cualquier otro valor se ignora. Si la persona llegó pidiendo una pantalla concreta, se respeta esa. Si tiene varios roles, se usa la redirección del primero que la tenga.
- Con la navegación oculta, la barra se pliega una sola vez al iniciar sesión. La persona puede volver a desplegarla cuando quiera. Si tiene varios roles, basta con que uno lo pida.
