---
route: /iam/bounded-context
---

# Bounded Contexts

Un bounded context es un área funcional de la aplicación (por ejemplo, la gestión de accesos) que agrupa sus módulos y los permisos que los protegen. Esta pantalla da de alta y mantiene esas áreas y los permisos de cada una. La usa quien administra los accesos de la aplicación.

## Consultar los bounded contexts

Abre **Bounded contexts** en el menú **IAM**. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra, para cada uno, su **Id de fila**, **Nombre**, **Raíz**, **Ordenar** y si está **Activo**. Si no hay resultados, aparece «No se encontraron bounded contexts.»

## Crear un bounded context

1. Pulsa **Nuevo Bounded Context**.
2. Escribe el **Nombre**. Es obligatorio y no puede superar los 128 caracteres.
3. Escribe la **Raíz**, el nombre corto de la carpeta del área en la aplicación (por ejemplo, `catalogo`). Es obligatoria, no puede superar los 64 caracteres y no puede repetirse en otro bounded context.
4. Si quieres, escribe un número entero en **Ordenar** para fijar la posición del bounded context.
5. Activa **Activo** si el bounded context debe estar disponible. Por defecto aparece desactivado.
6. Pulsa **Crear**.

El bounded context aparece en la lista. Si la **Raíz** ya existe, la pantalla avisa y no se guarda nada. El resto del comportamiento del formulario está en [Formularios](/manual/general.03-formularios).

<!-- video: bounded-context-crear -->

Los permisos se añaden después de crearlo: la sección **Permisos** solo aparece al editar (consulta [Gestionar los permisos de un bounded context](/manual/iam.bounded-context#iam.bounded-context.gestionar-los-permisos-de-un-bounded-context)).

## Gestionar los permisos de un bounded context

Al editar un bounded context, debajo del formulario aparece la sección **Permisos** con la lista de los permisos de ese bounded context. Muestra su **Row Id**, **Nombre**, **Bounded Context** y **Roles**, y funciona como cualquier [listado](/manual/general.02-listados). Los permisos se explican con detalle en [Permisos](/manual/iam.permission).

Para añadir un permiso:

1. Pulsa **Nuevo Permiso**.
2. En la ventana **Crear Permiso**, escribe el **Nombre**. Es obligatorio y no puede superar los 128 caracteres.
3. Pulsa **Crear**.

El permiso aparece en la lista y queda dentro de este bounded context.

Para cambiar o quitar un permiso, abre el menú de los tres puntos de su fila y elige **Editar** o **Eliminar**.
