---
route: /fiscal/tax
---

# Impuestos

El catálogo de impuestos recoge los impuestos que tu empresa contabiliza en SAP, cada uno con su porcentaje, su país y su código SAP. No es un registro legal de los tipos de cada país: refleja los códigos que ya tienes configurados en SAP. Esta pantalla la usan las personas que administran el catálogo fiscal.

La lista y los formularios funcionan como en el resto de la aplicación: consulta [Listados](/manual/general.02-listados) y [Formularios](/manual/general.03-formularios).

## Consultar el catálogo

Abre **Impuestos** dentro de **Fiscal**. La lista muestra el **Código SAP**, el **Código**, el **Nombre**, el **Porcentaje**, el **Grupo**, la **Categoría**, el **Ámbito**, el **País**, la **Región**, las **Posiciones fiscales** y si el impuesto está **Activo**. Si no hay resultados, aparece «No se encontraron impuestos.»

Una instalación nueva trae un catálogo por defecto de España, Portugal e Italia, para compras y ventas, con sus territorios (Canarias, Madeira y Azores). El **Código SAP** viene vacío: cada instalación lo rellena con el suyo. Si hace falta un impuesto que no está en el catálogo por defecto, créalo como se explica a continuación.

## Añadir un impuesto al catálogo
<!-- process: configure-tax -->

Para que un impuesto sea utilizable necesita un grupo y, normalmente, las posiciones fiscales para las que es elegible.

1. Comprueba que existe su **grupo**. Si no, [crea un grupo de impuesto](/manual/fiscal.tax-group#fiscal.tax-group.crear-un-grupo-de-impuesto).
2. Comprueba que existen las **posiciones fiscales** que necesitas. Si no, [crea una posición fiscal](/manual/fiscal.position#fiscal.position.crear-una-posicion-fiscal).
3. En esta pantalla, pulsa **Nuevo Impuesto**.
4. Rellena los campos (se explican en la tabla siguiente) y pulsa **Crear**.
5. Abre el impuesto con **Editar** y [elige sus posiciones fiscales](/manual/fiscal.tax#fiscal.tax.elegir-las-posiciones-fiscales-de-un-impuesto).

Los pasos 1 y 2 son opcionales: solo hacen falta si el grupo o las posiciones no existen todavía.

| Campo | Qué es |
| --- | --- |
| **Código SAP** | Código que este impuesto tiene en SAP (por ejemplo `S1`). Opcional, hasta 64 caracteres. Mientras esté vacío, el impuesto no está enlazado con SAP. |
| **Código** | Clave única del impuesto en el catálogo. Obligatorio, hasta 64 caracteres. Se recomienda en mayúsculas e incluir país y lado, por ejemplo `ES_VAT_21_P` (compras) y `ES_VAT_21_S` (ventas). |
| **Nombre** | Nombre visible, por ejemplo «IVA 21 %». Obligatorio, hasta 128 caracteres. |
| **Porcentaje** | Tipo del impuesto sobre la base, por ejemplo `21` o `5.2`. Obligatorio, siempre positivo, con hasta dos decimales. Si el impuesto resta (una retención), lo indica la **Categoría**, no el signo. |
| **Grupo** | Familia del impuesto (IVA, IGIC, retenciones...). Obligatorio. |
| **Categoría** | Cómo funciona el impuesto. Obligatoria. Consulta la tabla de categorías. |
| **Ámbito** | **Compras** (impuesto soportado, facturas de proveedores) o **Ventas** (impuesto repercutido, facturas a clientes). Obligatorio. Un mismo IVA del 21 % son dos impuestos, uno por ámbito, cada uno con su código SAP. |
| **País** | País que aplica el impuesto. Obligatorio. |
| **Región** | Territorio del país donde aplica, solo para impuestos que no cubren todo el país (IGIC en Canarias, IVA de Madeira o Azores). Vacío significa todo el país. Elige una región del país seleccionado. |
| **Activo** | Indica si el impuesto está disponible. Por defecto, activo. |

La lista muestra además el **ID de fila**, un número correlativo que asigna la aplicación.

### Categorías

| Categoría | Cuándo se usa |
| --- | --- |
| **IVA general** | IVA general, reducido o superreducido, IGIC o IPSI: se suma al total. |
| **Exento** | Operación exenta de IVA. |
| **Intracomunitario** | Operación dentro de la UE. |
| **Inversión del sujeto pasivo** | El comprador liquida el impuesto en lugar del vendedor. |
| **Recargo de equivalencia** | Recargo de comerciantes minoristas: se suma al total. |
| **Retención** | Retención de IRPF: se resta del total. |
| **Retención por alquiler** | Retención sobre alquileres de inmuebles urbanos: se resta del total. |
| **Suplido** | Gastos pagados por cuenta de un tercero, fuera de la base imponible. |
| **Exportación** | Venta a un país de fuera de la UE (solo ventas). |
| **IVA del país de destino (OSS)** | Venta a consumidores finales de la UE con el IVA del país de destino (solo ventas). |
| **Importación con DUA** | Importación de bienes despachada en aduana (solo compras). |
| **Importación de servicios** | Servicios contratados fuera de la UE (solo compras). |
| **Importación pendiente de despacho** | Importación aún sin despachar en aduana (solo compras). |
| **Régimen especial agrario** | Compensación a explotaciones agrarias (solo compras). |

El mismo 0 % puede ser exento, intracomunitario o inversión del sujeto pasivo: la categoría los distingue.

## Elegir las posiciones fiscales de un impuesto

Solo se puede hacer con el impuesto ya creado: al editarlo, el formulario muestra debajo la sección **Posiciones fiscales**. Indica con qué tipos de operación puede usarse el impuesto (por ejemplo, el IVA del 21 % vale para una empresa nacional, pero no para una intracomunitaria).

1. Abre el impuesto con **Editar**.
2. En la sección **Posiciones fiscales**, pulsa **Vincular**.
3. En la ventana **Posiciones fiscales**, busca las posiciones y márcalas.
4. Confirma con **Vincular**.

Las posiciones aparecen en la sección. Para quitarlas, pulsa **Desvincular** en su fila, o marca varias y pulsa **Desvincular seleccionados**. Un impuesto sin posiciones vinculadas no es elegible para ninguna posición fiscal.

## Desactivar un impuesto

1. Abre el impuesto con **Editar**.
2. Desmarca **Activo**.
3. Pulsa **Guardar**.

El impuesto sigue en el catálogo, marcado como inactivo. Desactiva en lugar de borrar los impuestos que ya se han usado.
