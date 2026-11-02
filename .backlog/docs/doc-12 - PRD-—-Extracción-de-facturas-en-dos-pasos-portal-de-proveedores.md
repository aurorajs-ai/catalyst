---
id: doc-12
title: PRD — Extracción de facturas en dos pasos (portal de proveedores)
type: specification
created_date: '2026-10-15 10:59'
updated_date: '2026-10-16 16:34'
---
# PRD — Extracción de facturas en dos pasos

Milestone: m-15 (Portal: Ingesta y extracción con IA). Diseño acordado con el propietario el 2026-10-15 (notas de T-271).

## Problema

Hay campos de factura que cada proveedor pone en un sitio distinto y con un nombre distinto (por ejemplo, el localizador por línea o el código de agencia en la cabecera de ACME). Un OCR especializado los lee mal o no los lee, y no sabe nada del proveedor. Hoy la única salida prevista era una extensión con código propio del cliente (`@app/acme`, T-167) y un paso de extensión genérico (T-270). Este PRD lo sustituye por una capacidad de producto, configurable con datos.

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

## Decisiones

1. **Paso 1 = OCR especializado.** Obligatorio y síncrono. En el paso 1 no hay un modelo: la confianza de un modelo no está calibrada, y el paso 2 necesita una puntuación fiable por campo. El puerto del paso 1 debe devolver la confianza de cada campo de cabecera, línea e impuesto (hoy la descarta).
2. **Paso 2 = modelo, opcional.** Va después de la identificación y siempre antes del motor de reglas. Se ejecuta si el perfil efectivo del proveedor tiene al menos un campo (obligatorio o no) o si algún campo con dato tiene una confianza por debajo de un umbral. Admite modo lote (Message Batches API) con el job aplazado (`moveToDelayed` + `DelayedError`). Un cliente sin paso 2 conecta un adaptador que no hace nada en el punto de composición.
3. **Conciliación.** En los campos que lee, el valor del paso 2 sustituye al del paso 1. El valor del paso 1 queda en la trazabilidad y el campo se marca como discrepante cuando los dos valores difieren.
4. **Discrepancias en el motor de reglas.** El portal publica un campo calculado por cada campo que el paso 2 puede leer (por ejemplo `DISCREPANCY_CF_LOCATOR`), generado desde el diccionario. Un campo es sensible cuando alguien escribe una regla para él; sin regla, la discrepancia solo queda en la trazabilidad. Los campos de línea se publican en la forma «alguna línea…»: el motor evalúa un campo declarado `isLine` posición a posición, y la condición se cumple si alguna posición la cumple.
5. **Diccionario de campos.** Gestionable en el portal: los campos fijos de cabecera y línea y los campos personalizados, cada uno con un texto de contexto para el prompt. Un campo personalizado nuevo aparece con el texto vacío.
6. **Perfiles de extracción.** Plantilla global, plantilla por sociedad y perfil por proveedor. Cada nivel declara campos (obligatorios o no), un contexto propio y valores admitidos. Herencia al leer, sin copia: manda el nivel más concreto campo a campo con la fila entera (obligatorio, contexto y valores admitidos); los contextos de distintos niveles no se suman, porque dos ubicaciones se contradicen. El contexto del diccionario va siempre aparte: describe qué es el campo, no dónde está. Al crear una fila en un nivel más concreto, el panel la rellena con el valor del nivel superior como guía. Si un campo obligatorio queda sin valor tras el paso 2, la factura pasa a revisión (T-276). Decidido con el propietario el 2026-10-16.
7. **Valores admitidos.** Se construye la funcionalidad completa aunque hoy no se use (decisión del propietario, uso estimado del 80 %). Queda para más adelante decidir si la validación va en el perfil, en el motor de reglas o en los dos.
8. **ACME.** El localizador y el código de agencia pasan a ser datos de perfil, no código de `@app/acme`. Revierte la decisión del 2026-09-18.

## Material reutilizable

El commit `86f9803e1` de la rama local `task/T-271` tiene un adaptador de Claude con salida estructurada (constructor de la petición, esquema de respuesta, mapeo, resolvedor de `ANTHROPIC_API_KEY`), el modo lote y el job aplazado de BullMQ, con sus tests.

## Huecos medidos

- El resultado normalizado del OCR descarta la confianza por campo en cabecera, líneas e impuestos (`shared/invoice-ocr/business-partner-portal-invoice-ocr.types.ts`); Azure la trae en cada campo (`azure/shared/types/business-partner-portal-azure-analyze-result.types.ts:22`).
- El motor de reglas solo registra los campos personalizados de cabecera, no los de línea (`purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts`).
- (Cerrado por T-293) El motor tiene seis operadores: `EXISTS`, `NOT_EXISTS`, `EQUALS`, `NOT_EQUALS`, `IN` y `NOT_IN`; los dos últimos comparan con una lista de valores.
