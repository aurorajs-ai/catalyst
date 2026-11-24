---
route: /iam/permission
---

# Permisos

Un permiso es una capacidad concreta del sistema que se puede conceder a los roles. Esta pantalla lista los permisos existentes, indica a qué Bounded Context pertenece cada uno y qué roles lo tienen. Para conceder permisos a un rol, consulta [roles](/manual/iam.role).

## Consultar los permisos

La lista muestra, por cada permiso, las columnas **Row Id**, **Nombre**, **Bounded Context** y **Roles** (los roles que tienen ese permiso, separados por comas).

Para buscar, filtrar, ordenar, elegir columnas o exportar, consulta [Listados](/manual/general.02-listados). Puedes buscar por **Nombre**, **Bounded Context** y **Roles**.

## Crear un permiso

1. Pulsa **Nuevo Permiso**.
2. Escribe el **Nombre** del permiso: es obligatorio, debe ser único y admite hasta 128 caracteres.
3. Elige el **Bounded Context** al que pertenece. Es obligatorio.
4. Pulsa **Crear**.

El permiso aparece en la lista, sin roles asignados. Para conceder el permiso a un rol, abre ese rol en [roles](/manual/iam.role).

Si tu cuenta no tiene ya concedido el permiso que intentas crear, la pantalla rechaza la operación con un aviso de permisos insuficientes. Los pasos generales del formulario están en [Formularios](/manual/general.03-formularios).

## Editar un permiso

Edita un permiso como cualquier registro: consulta [Formularios](/manual/general.03-formularios). Puedes cambiar el **Nombre** o el **Bounded Context**. Cambiar el nombre afecta a quien ya tiene el permiso, así que hazlo solo cuando sea necesario. Si tu cuenta no tiene concedido el permiso con el nombre nuevo, la pantalla rechaza el cambio con un aviso de permisos insuficientes.

## Eliminar un permiso

Elimina un permiso como cualquier fila: consulta [Eliminar una fila](/manual/general.02-listados#general.02-listados.eliminar-una-fila). El permiso desaparece de la lista y deja de estar concedido a los roles que lo tenían.
