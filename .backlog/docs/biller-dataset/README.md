# Dataset de origen — PoC Facturador Bip&Drive

Datos anonimizados entregados por el cliente. Es la fuente que el importador debe saber leer, y la
evidencia detrás de las descripciones de `cliter/biller/*.aurora.yaml`.

| | |
| --- | --- |
| Fichero | `Excel_datos_anonimizado_avvale.xlsx` (Microsoft Excel 2007+, 180 KB) |
| PRD que lo describe | `doc-1 — PRD — POC: Facturador Bip&Drive` |
| Medido el | 2026-09-14 |

## Hojas y destino

| Hoja | Filas | Columnas | Agregado destino |
| --- | --- | --- | --- |
| `Cliente` | 7 | 53 | `biller/customer` |
| `Panes` | 18 | 47 | `biller/device` |
| `Transacciones` | 436 | 72 | `biller/transit` |
| `Anticipos_Transacciones` | 124 | 25 | `biller/service` |
| `Promociones` | 11 | 8 | sin agregado propio — ver abajo |
| `PromocionAgregador` | 9 | 7 | sin agregado propio — ver abajo |

Las cuatro primeras cifras coinciden exactamente con las que declara el PRD.

El modelo consume una fracción de las columnas: 13 de las 53 de `Cliente`, 11 de las 47 de `Panes`.
El resto es contexto del CRM de origen y no se importa.

## Las promociones no tienen agregado, y es deliberado

`Promociones` liga un código `O###` a un dispositivo (`id_obe_PAN`) con una vigencia.
`PromocionAgregador` describe ese código; sus columnas son de Salesforce (`RecordTypeId`,
`BYD_GroupingCodeTxt__c`).

El bounded context resolvió la promoción como `tariff` (decisión D2: «lo que el cliente llama
promoción, porque su precio ya incluye el descuento que lleva»). Los códigos del dataset lo
confirman: `tariff.aurora.yaml` cita `O387` y `O4`, y ambos son valores de
`Promociones.producto_id_promocion_PAN`. Los nueve códigos presentes son O4, O176, O309, O327, O375,
O384, O387, O392 y O413.

Queda una decisión abierta para el importador: el Excel no trae ni porcentaje, ni importe, ni regla
de la promoción — solo su vigencia y su descripción. El PRD ya lo advierte.

## Dos trampas del fichero, medidas

Un importador ingenuo falla con las dos.

**1. Las celdas vacías no existen en el XML.** Un `.xlsx` omite la celda en lugar de guardarla
vacía, así que las filas no son rectangulares. En `Transacciones` faltan 1120 celdas de las 31 392
que tendría una rejilla completa, y las 436 filas están incompletas. Leer por posición secuencial
desplaza las columnas y corrompe el mapeo en silencio. Hay que leer por la referencia de celda
(`A1`, `B1`, …), nunca por el orden de aparición.

| Hoja | Celdas presentes | Si fuese rectangular | Filas incompletas |
| --- | --- | --- | --- |
| `Cliente` | 364 | 371 | 7 de 7 |
| `Panes` | 833 | 846 | 13 de 18 |
| `Promociones` | 78 | 88 | 10 de 11 |
| `PromocionAgregador` | 61 | 63 | 2 de 9 |
| `Transacciones` | 30 272 | 31 392 | 436 de 436 |
| `Anticipos_Transacciones` | 3100 | 3100 | 0 de 124 |

**2. `NULL` viaja como texto.** 13 493 celdas contienen la cadena literal `NULL`, no una celda
vacía: 565 en `Panes`, 12 563 en `Transacciones` (el 41 % de sus celdas presentes), 244 en
`Anticipos_Transacciones`, 113 en `Cliente`, 8 en `PromocionAgregador`. Sin normalizarla, esa cadena
entra en la base de datos como un valor válido.

## Anonimización

Comprobada por la forma de los campos, sin leer valores. Los NIF siguen todos el patrón
`99999999A`, y las matrículas no tienen forma de matrícula. Los siete clientes tienen NIF, IBAN y
correo distintos entre sí, así que la anonimización conserva la unicidad que el import necesita.

## Lo que falta

La factura de ejemplo de Bip&Drive. El PRD la usa como referencia del layout HTML/PDF y no está en
el repositorio.
