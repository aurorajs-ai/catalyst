---
route: /iam/tenant
---

# Tenants

Un tenant es una organización (una empresa, un departamento o un cliente) que tiene su propio espacio de datos. Esta pantalla sirve para dar de alta los tenants, organizarlos en jerarquías y ver qué cuentas pertenecen a cada uno. Las herramientas comunes de la lista se explican en [Listados](/manual/general.02-listados) y las del formulario en [Formularios](/manual/general.03-formularios).

## Crear un tenant

1. Pulsa **Nuevo Tenant**.
2. Escribe el **Nombre** (obligatorio, hasta 128 caracteres).
3. Si quieres, escribe un **Código** corto y único, por ejemplo `ACME` (hasta 64 caracteres).
4. Si el tenant depende de otro, elige el **Tenant padre** en la lista desplegable. Déjalo vacío para un tenant de primer nivel.
5. Activa **Activo** si el tenant debe quedar habilitado. Un tenant nuevo nace desactivado.
6. Pulsa **Crear**.

El tenant aparece en la lista. Si el código ya lo usa otro tenant, la pantalla avisa y no se guarda nada.

## Organizar tenants en jerarquías

Cada tenant puede tener un **Tenant padre**, de modo que puedes reflejar divisiones, filiales o departamentos de una misma organización.

1. En la lista, abre el menú de los tres puntos del tenant y elige **Editar**.
2. En **Tenant padre**, elige el tenant del que depende o déjalo vacío para que sea de primer nivel.
3. Pulsa **Guardar**.

La columna **Tenant** de la lista muestra el nombre del padre de cada fila.

## Activar o desactivar un tenant

1. Abre el tenant con **Editar**.
2. Cambia el interruptor **Activo**.
3. Pulsa **Guardar**.

La columna **Activo** de la lista refleja el cambio.

## Ver las cuentas de un tenant

La columna **Cuentas** de la lista muestra los correos de las cuentas que pertenecen a cada tenant. Puedes buscar y filtrar por ella como por cualquier otra columna.

Esta pantalla no asigna cuentas a tenants. Para dar acceso a una persona, consulta [cuentas](/manual/iam.account).

## Tenants gestionados por otro módulo

Algunos tenants los crea y los mantiene otro módulo de la aplicación. La columna **Gestionado por** indica cuál; queda vacía en los tenants que se gestionan desde esta pantalla.

En un tenant gestionado el menú de la fila ofrece **Ver** en lugar de **Editar** y **Eliminar**. Al abrirlo, el aviso **Registro gestionado** explica que debes editarlo o eliminarlo desde el módulo que lo gestiona; los campos aparecen bloqueados y solo puedes pulsar **Volver**.

## Editar o eliminar un tenant

Se hacen como en cualquier lista: consulta [Actuar sobre una fila](/manual/general.02-listados#general.02-listados.actuar-sobre-una-fila) y [Eliminar una fila](/manual/general.02-listados#general.02-listados.eliminar-una-fila). Los tenants gestionados por otro módulo no se pueden editar ni eliminar desde aquí.
