---
route: /business-partner-portal/legal-entity-contact
---

# Contactos de sociedad

Un contacto de sociedad es una persona que recibe por correo los avisos del tratamiento de facturas de una sociedad. Cada contacto pertenece a una sola sociedad y elige a qué tipos de aviso se suscribe. La usan las personas que administran el portal.

## Consultar los contactos

Abre **Contactos de sociedad** en el menú del portal. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra, para cada contacto, su **Sociedad**, su **Nombre**, su **Correo electrónico**, su **Idioma**, sus **Tipos de aviso** y si está **Activo**. Si no hay resultados, aparece «No se encontraron contactos de sociedad.»

## Editar un contacto

Para abrir el formulario de un contacto y guardarlo, consulta [Formularios](/manual/general.03-formularios). En esta pantalla el formulario se abre en una ventana. Estos son sus campos; los marcados con asterisco son obligatorios.

1. Cambia el **Nombre** *. Máximo 128 caracteres.
2. Cambia el **Correo electrónico** *: la dirección donde llegan los avisos. Máximo 128 caracteres.
3. Elige el **Idioma** en que el contacto recibe los avisos. Si no eliges ninguno, se usa el idioma por defecto de la plataforma.
4. Elige los **Tipos de aviso** a los que se suscribe. Puedes elegir varios; la lista muestra el primero y cuántos más hay. Sin ningún tipo, el contacto no recibe avisos.
5. Activa o desactiva **Activo**.
6. Pulsa **Guardar**.

La sociedad de un contacto no se cambia desde el formulario.

## Elegir los tipos de aviso

Cada tipo de aviso se envía en un momento concreto del tratamiento de las facturas de la sociedad. Las etiquetas aparecen tal como las muestra la pantalla.

| Tipo de aviso | Cuándo se envía |
| --- | --- |
| Duplicate Invoice | Una factura pasa a revisión por estar duplicada. |
| Blocked Without Supplier | Una factura pasa a revisión porque no se ha podido asignar un proveedor. |
| Invoice In Review | Una factura pasa a revisión por un motivo que no tiene aviso propio. |
| Sap Send Error | Falla el envío de una factura al ERP. |
| Hold Released | Se libera la retención de una factura. |
| Incomplete Legal Entity Configuration | La plataforma no puede leer el buzón de la sociedad porque su proveedor de correo ha rechazado las credenciales, o no puede archivar las facturas de la sociedad por un problema de conexión con el archivo. No se repite por cada factura. Consulta [Sociedades](/manual/business-partner-portal.legal-entity). |
| CIF de proveedor no coincide | Una factura pasa a revisión porque el CIF del proveedor leído en ella no coincide con el del proveedor asignado. |

Cuando se produce un hecho de estos, la plataforma envía un correo a cada contacto **Activo** de esa sociedad suscrito a ese tipo de aviso, uno por contacto y en su **Idioma**. Un contacto desactivado no recibe nada, pero se conserva. Si un correo no puede entregarse, el tratamiento de la factura continúa sin él.

## Desactivar un contacto

1. Abre el contacto y desactiva **Activo**.
2. Pulsa **Guardar**.

El contacto deja de recibir avisos y sigue en la lista, para que puedas reactivarlo. Para eliminar un contacto, consulta [Listados](/manual/general.02-listados).
