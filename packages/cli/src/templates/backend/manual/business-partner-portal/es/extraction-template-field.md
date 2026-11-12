---
route: /business-partner-portal/extraction-template-field
---

# Plantilla de extracción

La plantilla de extracción es el nivel global del perfil de extracción: para cada campo del [diccionario](/manual/business-partner-portal.extraction-field), dice si es obligatorio, qué instrucciones adicionales se dan para leerlo y qué valores se espera que tome. Se aplica a todas las facturas, salvo que una sociedad o un proveedor definan su propia configuración del mismo campo. La usan las personas que afinan la extracción.

## Consultar la plantilla

Abre **Extracción > Plantilla de extracción** en el menú del portal. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra, para cada fila, el **Campo de extracción**, si es **Obligatorio**, su **Contexto** y sus **Valores admitidos**. Si no hay resultados, aparece «No se encontraron campos de la plantilla de extracción.»

## Entender los tres niveles del perfil

El perfil de extracción dice, campo a campo, cómo se lee una factura. Se configura en tres niveles, cada uno en su pantalla:

| Nivel | Se aplica a | Dónde se configura |
| --- | --- | --- |
| Global | Todas las facturas | Esta pantalla, **Plantilla de extracción** |
| Sociedad | Las facturas dirigidas a esa sociedad | El bloque **Campos de extracción de la sociedad** de [Sociedades](/manual/business-partner-portal.legal-entity) |
| Proveedor | Las facturas de ese proveedor | El bloque **Campos de extracción del partner** de [Partners](/manual/business-partner-portal.business-partner) |

Para cada campo, manda el nivel más concreto que tenga una fila: primero el proveedor, después la sociedad y, si no, el global.

- La fila ganadora se aplica entera: su **Obligatorio**, su **Contexto** y sus **Valores admitidos**. Nunca se mezclan datos de dos niveles.
- Los contextos de los niveles no se suman. Si la fila ganadora tiene el contexto vacío, el campo se lee sin contexto propio, aunque el nivel global lo tenga escrito. Lo mismo ocurre con los valores admitidos.
- Cada campo se resuelve por separado: uno puede salir de la configuración del proveedor y otro de la global.
- El contexto del perfil complementa al contexto del campo en el [diccionario](/manual/business-partner-portal.extraction-field): el diccionario explica qué es el campo y el perfil dice qué cambia en este caso.
- Un campo que no tiene fila en ningún nivel no forma parte del perfil.
- Mientras una factura no tiene proveedor o sociedad asignados, solo se aplican los niveles que sí se conocen; si no hay ninguno, solo el global.

Cada nivel admite una sola fila por campo (y, en los niveles de sociedad y proveedor, por sociedad o proveedor). Una fila no cambia de campo después de crearse. Si eliminas la fila de un nivel, el campo vuelve a regirse por el nivel inmediatamente superior.

Al añadir una fila en el nivel de sociedad o de proveedor, el formulario se rellena con los valores del nivel superior, solo como punto de partida: la fila nueva no queda enlazada a ella. Si más tarde cambias el nivel superior, el cambio llega a todas las sociedades y proveedores que no tengan fila propia para ese campo.

## Entender la segunda lectura de la factura

La extracción de una factura tiene dos pasos. En el primero, la plataforma lee el documento y rellena la factura. El paso 2 es una segunda lectura, automática, en una sola llamada: vuelve sobre los campos del perfil de la factura y, si la factura es dudosa, revisa la duda y propone correcciones.

El paso 2 usa el perfil de esta pantalla, el de la sociedad y el del proveedor, tal como se explica arriba. Por eso un buen **Contexto** y unos buenos **Valores admitidos** mejoran lo que el paso 2 devuelve. Esto es lo que ve la persona que revisa:

- El valor del paso 2 sustituye al del paso 1 solo mientras nadie lo haya corregido a mano: una corrección humana se conserva.
- Si el paso 2 no encuentra el dato, no escribe nada.
- Cuando los dos pasos leen un campo y no coinciden, el campo se anota como discrepante. Una discrepancia no manda la factura a revisión por sí sola: solo lo hacen las reglas que tu organización haya definido sobre ellas.
- Si el paso 2 falla, la factura queda **En revisión** con el motivo **Ampliación fallida**. Se puede repetir el paso 2, o corregir a mano y continuar. Consulta [Facturas de compra](/manual/business-partner-portal.purchase-invoice-header).
- Un campo marcado como **Obligatorio** en el perfil efectivo que quede vacío en la factura la deja en revisión con el motivo **Faltan campos obligatorios**.

## Añadir un campo a la plantilla

Para abrir el formulario y guardarlo, consulta [Formularios](/manual/general.03-formularios). El formulario se abre en una ventana.

1. Pulsa **Nuevo Campo de la plantilla de extracción**.
2. Elige el **Campo de extracción** *. Cada opción muestra su código y, entre paréntesis, su ámbito y su origen. Solo puede haber una fila por campo.
3. Activa **Obligatorio** si la factura no está completa sin este campo.
4. Escribe el **Contexto**: instrucciones adicionales para ayudar en la extracción. Úsalo para lo que es específico de esta configuración; lo general del campo va en el diccionario.
5. Añade los **Valores admitidos**: los valores que el campo suele tomar, por ejemplo los códigos de una lista cerrada. Cada valor admite hasta 128 caracteres. Se añaden uno a uno o en bloque.
6. Pulsa **Crear**.

La fila aparece en la lista.

## Editar o eliminar una fila

1. En la fila, abre el menú de fila y pulsa **Editar** o **Eliminar**.
2. Al editar, cambia el **Obligatorio**, el **Contexto** o los **Valores admitidos** y pulsa **Guardar**. El **Campo de extracción** ya no se puede cambiar: si te equivocas, elimina la fila y crea otra.

Al eliminar una fila, el campo deja de tener configuración global; si ninguna sociedad ni proveedor la tiene tampoco, deja de formar parte del perfil.

## Configurar el perfil de extracción de principio a fin

<!-- process: configure-extraction-profile -->

Este recorrido define cómo se lee cada campo de las facturas: de forma general, por sociedad o por proveedor.

1. Si un campo necesita una explicación propia, [escribe su contexto en el diccionario](/manual/business-partner-portal.extraction-field#business-partner-portal.extraction-field.escribir-el-contexto-de-un-campo) (paso opcional).
2. [Añade el campo a la plantilla](/manual/business-partner-portal.extraction-template-field#business-partner-portal.extraction-template-field.anadir-un-campo-a-la-plantilla): es el nivel general, que vale para todas las facturas.
3. Si una sociedad necesita otra configuración, [configura el perfil de la sociedad](/manual/business-partner-portal.legal-entity#business-partner-portal.legal-entity.configurar-el-perfil-de-extraccion-de-la-sociedad) (paso opcional).
4. Si un proveedor necesita otra configuración, [configura el perfil del proveedor](/manual/business-partner-portal.business-partner#business-partner-portal.business-partner.configurar-el-perfil-de-extraccion-de-un-partner) (paso opcional).

Para cada campo manda la fila más concreta; se explica en [los tres niveles del perfil](/manual/business-partner-portal.extraction-template-field#business-partner-portal.extraction-template-field.entender-los-tres-niveles-del-perfil).
