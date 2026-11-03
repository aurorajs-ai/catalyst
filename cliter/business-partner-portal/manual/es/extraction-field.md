---
route: /business-partner-portal/extraction-field
---

# Diccionario de extracción

El diccionario de extracción reúne los campos que la lectura automática de una factura sabe buscar, de cabecera y de línea. Para cada campo guarda un contexto: un texto que explica qué es el campo y dónde suele aparecer en el documento, para que la lectura lo encuentre mejor. Esta pantalla la usan las personas que afinan la extracción.

Los campos del diccionario no se crean ni se eliminan a mano: lo único que se edita es el contexto.

## Consultar el diccionario

Abre **Extracción > Diccionario de extracción** en el menú del portal. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra, para cada campo, su **Ámbito**, su **Código**, su **Origen** y su **Contexto**. Si no hay resultados, aparece «No se encontraron campos de extracción.»

| Columna | Valores |
| --- | --- |
| **Ámbito** | **Cabecera**: un dato de la factura entera. **Línea**: un dato de cada línea de la factura. |
| **Origen** | **Fijo**: campo que trae el portal. **Personalizado**: campo personalizado de la factura que tu instalación ha definido. |

## Entender de dónde salen los campos

- Los campos **Fijo** vienen con el portal. Se cargan una sola vez al instalarlo; después, el contexto que escribas nunca se sobrescribe.
- Cada campo personalizado activo de la cabecera o de las líneas de la factura de compra tiene su propia fila **Personalizado**, con el mismo código que el campo personalizado. Se define en [Definiciones de campos personalizados](/manual/tools.custom-field-definition).
- Un campo personalizado nuevo entra en el diccionario con el contexto vacío.
- Cuando un campo personalizado deja de estar activo, su fila sale del diccionario. Con ella se borran su configuración global, la de las sociedades y la de los proveedores, para que no quede ninguna fila huérfana. Consulta [Plantilla de extracción](/manual/business-partner-portal.extraction-template-field).

## Escribir el contexto de un campo

Para abrir el formulario y guardarlo, consulta [Formularios](/manual/general.03-formularios). El formulario se abre en una ventana.

1. En la fila del campo, abre el menú de fila y pulsa **Editar**.
2. Escribe el **Contexto**: la definición del contenido del campo, es decir, qué es y dónde suele aparecer. Un ejemplo: «Fecha en que el proveedor emite la factura; suele figurar arriba, junto al número».
3. Pulsa **Guardar**.

Los campos **Ámbito**, **Código** y **Origen** aparecen, pero no se pueden cambiar.

El contexto del diccionario describe el campo en general. Si una sociedad o un proveedor necesitan instrucciones propias para un campo, se escriben en su perfil, que es otro texto distinto y no lo sustituye. Consulta [Plantilla de extracción](/manual/business-partner-portal.extraction-template-field).
