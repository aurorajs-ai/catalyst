---
id: doc-12
title: PRD — Extracción de facturas en dos pasos (portal de proveedores)
type: specification
created_date: '2026-10-15 10:59'
updated_date: '2026-10-16 16:34'
---
# PRD — Extracción de facturas en dos pasos

Milestone: m-15 (Portal: Ingesta y extracción con IA). Diseño acordado con el propietario el 2026-10-15 (notas de T-271). Estado: construido (T-273 a T-277, T-293). Lo construido se describe en H-046, H-047, H-048, PEF-001/002, EF-001..004.

## Problema

Hay campos de factura que cada proveedor pone en un sitio distinto y con un nombre distinto (por ejemplo, el localizador por línea o el código de agencia en la cabecera de IAG7). Un OCR especializado los lee mal o no los lee, y no sabe nada del proveedor. La salida prevista antes era una extensión con código propio del cliente (T-167) y un paso de extensión genérico (T-270); ambas se cerraron sin construir. Este PRD las sustituye por una capacidad de producto, configurable con datos y ya construida.

## Flujo

```
Paso 1 (obligatorio, síncrono): OCR especializado (Azure DI)
   --> campos + confianza por campo + CIF
   |
Identificación del proveedor (CIF contra el maestro, F7) y de la sociedad
   |
Paso 2 (opcional): modelo (Claude) con el contexto del proveedor
   --> contrasta los campos del perfil efectivo del proveedor
       y los campos con dato cuya confianza es poco fiable
   |
Motor de reglas
```

Estados y orden real: Recibida → (identificación solo si el perfil pide paso 2) → Extendiendo (paso 2) → Extraída → Procesando: comprobación de campos obligatorios, validación fiscal, control de duplicados y tabla de negocio del motor de reglas. Si el paso 2 falla, la factura queda En revisión con «Paso 2 fallido» y puede repetirlo.

## Decisiones

1. **Paso 1 = OCR especializado.** Obligatorio y síncrono. En el paso 1 no hay un modelo: la confianza de un modelo no está calibrada, y el paso 2 necesita una puntuación fiable por campo. El puerto del paso 1 devuelve la confianza de cada campo de cabecera, línea e impuesto (0 a 1; `null` si el OCR no la dio o el valor lo calcula el mapeo) y la factura la guarda junto a cada valor.
2. **Paso 2 = modelo, opcional.** Va después de la identificación y siempre antes del motor de reglas. Se ejecuta si el perfil efectivo del proveedor tiene al menos un campo (obligatorio o no) o si algún campo con dato tiene una confianza por debajo de un umbral. El umbral es una clave de configuración editable sin redeploy; vacío, apaga ese disparador y deja solo el del perfil. Solo cuentan los campos del diccionario (un importe de impuesto nunca cuenta). Admite modo lote (Message Batches API) con el job aplazado (`moveToDelayed` + `DelayedError`); el modo lote es otra clave de configuración y un lote aún en proceso se consulta cada 5 minutos. El producto trae enlazado el adaptador de Claude, que exige clave de API al arrancar; un cliente sin paso 2 conecta un adaptador que no hace nada en el punto de composición (`@config`).
3. **Conciliación.** El valor del paso 2 sustituye al actual solo si éste sigue igual al extraído por el paso 1: una corrección humana posterior se conserva. Una respuesta vacía o ilegible no escribe nada (queda en la traza). Un campo es discrepante solo cuando existen los dos valores y difieren; rellenar un hueco no es discrepancia. Un valor sustituido pierde su confianza (la de un modelo no es del OCR). El valor del paso 1 y el del paso 2 quedan en la traza; la lista de campos discrepantes se guarda en la factura (sin valores) y la vacía toda entrada manual a Extraída. Un campo cifrado nunca se escribe ni se traza.
4. **Discrepancias en el motor de reglas.** El portal publica un campo calculado por cada campo que el paso 2 puede leer (por ejemplo `DISCREPANCY_CF_LOCATOR`), generado desde el diccionario. Un campo es sensible cuando alguien escribe una regla para él; sin regla, la discrepancia solo queda en la trazabilidad. Los campos de línea se publican en la forma «alguna línea…»: el motor evalúa un campo declarado `isLine` posición a posición, y la condición se cumple si alguna posición la cumple.
5. **Diccionario de campos.** El portal permite consultar el diccionario y editar solo el texto de contexto de cada fila: no se crean ni se borran filas a mano (los fijos se siembran una vez; los personalizados siguen a las definiciones activas de campo personalizado). Un campo personalizado nuevo aparece con el contexto vacío; al dejar de estar activo sale y se borran sus filas de plantilla y perfiles.
6. **Perfiles de extracción.** Plantilla global, plantilla por sociedad y perfil por proveedor. Cada nivel declara campos (obligatorios o no), un contexto propio y valores admitidos. Herencia al leer, sin copia: manda el nivel más concreto campo a campo con la fila entera (obligatorio, contexto y valores admitidos); los contextos de distintos niveles no se suman, porque dos ubicaciones se contradicen. El contexto del diccionario va siempre aparte: describe qué es el campo, no dónde está. Al crear una fila en un nivel más concreto, el panel la rellena con el valor del nivel superior como guía. La precedencia es: proveedor, si no sociedad de la factura, si no plantilla global. La comprobación de obligatorios corre en cada paso por En proceso, no solo tras el paso 2: pone el aviso «campos obligatorios sin valor», escribe en la traza los campos (y las líneas) que faltan y deja la factura En revisión (T-276). Precarga: un proveedor toma la fila de una de sus sociedades y, si no hay, la global; una sociedad toma la global; la fila guardada no queda enlazada. Decidido con el propietario el 2026-10-16.
7. **Valores admitidos.** Construido: cada nivel guarda valores admitidos y se envían al modelo como indicación en el prompt. No se valida la respuesta contra ellos (decisión aplazada).
8. **IAG7.** Construido como campos personalizados (`agencyCode` de cabecera y `locator` de línea) cuyas definiciones siembra la extensión del cliente al arrancar; qué proveedor lo lee y con qué contexto es dato de perfil. El adaptador de envío lee `locator` por clave. Revierte la decisión del 2026-09-18.

## Material reutilizable

Incorporado: adaptador de Claude con salida estructurada, modo lote y job aplazado (`moveToDelayed` + `DelayedError`) viven en el BC. La rama `task/T-271` no se fusiona.

## Huecos medidos

- (Cerrado por T-273) El resultado normalizado del OCR descarta la confianza por campo en cabecera, líneas e impuestos (`shared/invoice-ocr/business-partner-portal-invoice-ocr.types.ts`); Azure la trae en cada campo (`azure/shared/types/business-partner-portal-azure-analyze-result.types.ts:22`).
- (Cerrado por T-277) El motor de reglas solo registra los campos personalizados de cabecera, no los de línea (`purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts`).
- (Cerrado por T-293) El motor tiene seis operadores: `EXISTS`, `NOT_EXISTS`, `EQUALS`, `NOT_EQUALS`, `IN` y `NOT_IN`; los dos últimos comparan con una lista de valores.
