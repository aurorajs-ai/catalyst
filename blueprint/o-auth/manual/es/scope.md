---
route: /o-auth/scope
---

# Scopes

Un scope es un nombre que identifica un tipo de acceso que una aplicación puede pedir al iniciar sesión (por ejemplo `EDIT`). Esta pantalla mantiene el catálogo de scopes; la usan las personas que administran el acceso por OAuth.

Esta pantalla sigue el funcionamiento común de las listas y los formularios: consulta [Listados](/manual/general.02-listados) y [Formularios](/manual/general.03-formularios).

## Crear un scope

1. Pulsa **Nueva Scope**.
2. Escribe el **Código** (obligatorio, hasta 64 caracteres). Es el nombre corto con el que se identifica el scope: no puede repetirse. Se recomienda mayúsculas y guiones bajos, por ejemplo `READ_USERS`.
3. Escribe el **Nombre** (obligatorio, hasta 128 caracteres), que explica el scope a quien lo lee.
4. Pulsa **Crear**.

El scope aparece en la lista. La columna **Roles** muestra los roles vinculados al scope; este formulario no permite cambiarlos.

## Qué cambia al crear un scope

Crear, editar o eliminar un scope solo cambia el catálogo. No modifica lo que puede hacer una cuenta: eso depende de los roles de la cuenta, que se administran en [Roles](/manual/iam.role).

## Editar o eliminar un scope

Usa el menú de tres puntos de la fila: consulta [Actuar sobre una fila](/manual/general.02-listados#general.02-listados.actuar-sobre-una-fila) y [Eliminar una fila](/manual/general.02-listados#general.02-listados.eliminar-una-fila).
