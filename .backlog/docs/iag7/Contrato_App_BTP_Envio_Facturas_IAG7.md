---
id: doc-13
title: Contrato de la app de BTP de IAG7 para el envío de facturas
type: specification
created_date: '2026-10-16 10:00'
---
# Contrato de la app de BTP de IAG7 para el envío de facturas

Resultado del spike T-158. Fija cómo envía el portal una factura a IAG7 y qué decide eso en T-159, T-279, T-280 y T-281. Estado: construido y archivado (T-159, T-279, T-280, T-281 en Done; PR #504).

## Resumen

- El portal no envía las facturas a S/4. Las envía a una app propia de IAG7 en BTP (Cloud Foundry), que las valida y después las vuelca en SAP.
- Hay un único método: `POST /travel/invoice`, JSON, autenticado con un token OAuth2 *client credentials* de XSUAA.
- El acuse es el id interno de la factura en BTP. No es un documento de SAP: la factura queda en BTP hasta que pasa sus validaciones.
- La app responde 200 siempre que recibe la factura. No valida nada en la llamada: un job posterior de BTP agrupa los expedientes y los valida. El portal no se entera del resultado. Para el portal, `SENT` significa que BTP recibió la factura, no que esté contabilizada en SAP.
- Los impuestos viajan por línea con porcentaje, neto e importe, **sin `taxCode`**. BTP asigna el código al bajar la factura a SAP; si no puede, la factura no baja y se queda en BTP.
- La clave de una factura en BTP es `reference` + proveedor + año. Un reenvío con la misma clave actualiza la factura existente y devuelve el mismo id.
- El `SapClient` de `sap-integration` no participa en el envío: el host y la autenticación son otros.

## Entorno y autenticación

| Dato | QAS |
| --- | --- |
| Endpoint | `https://travel-invoice-test.cfapps.eu20-001.hana.ondemand.com/travel/invoice` |
| Especificación OpenAPI | `https://travel-invoice-test.cfapps.eu20-001.hana.ondemand.com/v3/api-docs` (pública) |
| Token | `POST https://iag7-integration-suite-test.authentication.eu20.hana.ondemand.com/oauth/token` |

Petición de token:

- Cabecera `Authorization: Basic base64(clientId:clientSecret)`.
- Cuerpo `application/x-www-form-urlencoded`: `grant_type=client_credentials`, `response_type=token`.
- Respuesta medida: `token_type: bearer`, `expires_in: 3599`, `scope: uaa.resource`.

El desarrollador de BTP recomienda pedir un token por llamada. Las credenciales de QAS no están en el repositorio. En producción cambian las URL y las credenciales.

## Petición

- `Content-Type: application/json`, `Authorization: Bearer <token>`.
- El cuerpo es un **array** de `InvoiceDTO`. El portal envía una factura por llamada: es lo que BTP espera, y cada factura tiene así su propio acuse y su propio reintento. Se pide un token nuevo por cada envío.
- Las fechas van como instante UTC a medianoche: `2026-10-15T00:00:00.000Z`. Una columna `date` del portal se convierte sin desplazamiento de zona.
- Todas las facturas son en EUR. El contrato no tiene un campo de moneda. El portal no lo comprueba: la moneda de la factura no viaja ni se valida antes del envío.

## Respuesta

```json
{ "content": ["8994fd36-807a-400b-98db-d8048c6681df"], "lstMessage": null }
```

- `content`: un array con el id de BTP (UUID) de la factura. Es el acuse que guarda el portal en `purchase-invoice-header.externalId`. Solo se midió con una factura por llamada; con un lote, el orden de los ids no está comprobado.
- `lstMessage`: `null` cuando todo va bien. La especificación dice «vacío», así que el adaptador acepta `null` y `[]`.
- Cada mensaje tiene `messageType` (`S`, `I`, `W`, `E`) y `message`. Según el desarrollador, en un lote solo se rechaza la factura que falla, y el mensaje la identifica.

## Errores

- La app responde **HTTP 200** aunque haya errores funcionales. Al recibir la factura no la valida: lo hace después un job de BTP que agrupa los expedientes. Los errores se quedan en BTP, donde se corrige o se borra la factura.
- Ninguna de las siete sondas devolvió un mensaje, ni siquiera la de un total de 999 € con líneas que suman 110 €.
- El estado de una factura (validada, con error, contabilizada en SAP) solo se ve dentro de BTP. El desarrollador ofrece crear un servicio de consulta si el portal lo necesita; hoy ningún requisito lo pide.
- Por eso la factura pasa a «Error» en el portal, con el aviso «Error al enviar al ERP» y el aviso a los contactos de la sociedad:
  - se reintenta antes (espera exponencial, 5 intentos por defecto) solo un fallo de transporte: red, tiempo agotado (30 s por petición), token no obtenido, 401 o 5xx;
  - pasa a Error de inmediato cualquier otro 4xx, un 200 con mensaje `E`, un 200 sin id, un cuerpo ilegible, una factura sin sociedad, sin número de factura del proveedor o sin fecha;
  - un 200 con mensajes `S`, `I` o `W` se confirma y los mensajes se guardan en la traza;
  - la factura sale de Error solo con Reprocesar.
- La validación aritmética del portal (reglas de impuestos y tolerancias de la sociedad) es la única barrera antes del envío.

## Idempotencia

La clave de una factura en BTP es **`reference` + proveedor + año**, y no se puede repetir. La sonda 02 reenvió el cuerpo de la sonda 01 y BTP devolvió **el mismo id**: un reenvío con la misma clave actualiza la factura, no la duplica. Para T-159:

- Un reintento tras un fallo de transporte es seguro: no crea una segunda factura en BTP.
- Dos facturas distintas con la misma clave se pisan en BTP. Es el caso de un duplicado que un revisor fuerza en el portal (`isDuplicateForced`): el segundo envío sobrescribe el primero.
- En el portal el doble envío se evita con un único trabajo por factura (`send-<id>`), y el trabajo solo envía mientras la factura siga en estado listo para enviar.
- Decisión de T-159: un duplicado forzado se envía igual; ambas facturas del portal comparten `externalId`.

## Impuestos

- Solo cuenta `invoicePositionDTO[].invoicePositionTaxDTO[]`. Cada línea lleva una lista, así que admite varios impuestos.
- Cada entrada lleva `taxPercent`, `amount` y `netAmount`. **No se envía `taxCode`.**
- `invoiceTaxDTO` es un resumen visual: se envía con el desglose de cabecera. `taxType`, `rate` y `taxAmount` de la cabecera se ignoran.

BTP asigna el `taxCode` cuando baja la factura a SAP, con su propia lógica (tipo de producto, régimen…). Si no puede asignarlo, la factura no baja a SAP y se queda en BTP.

Consecuencias:

- `tax.externalId` no viaja a IAG7. Un impuesto sin pareja en el catálogo no impide el envío, así que IAG7 puede activar `legalEntity.sendWithUnmatchedTaxes` (T-211). El riesgo de un impuesto sin código pasa a BTP, que retiene la factura. Sin el indicador, un impuesto sin pareja deja la factura en revisión antes de llegar al envío.
- Un impuesto ambiguo no llega nunca a estado listo para envío: lo decide la regla del portal, no BTP.

Casos medidos (todos aceptados con 200, sin mensajes; el código se asigna después, en BTP):

| Caso | Entradas de la línea | id BTP | Qué hace la app |
| --- | --- | --- | --- |
| 0 % exento | `0 %` | `a6d5816a-e800-4c76-9257-bf04ad3f5cbb` | La acepta; el código lo asigna BTP al bajar a SAP |
| Recargo de equivalencia | `21 %` + `5,2 %` | `13479563-84ad-4d84-bdc5-2a2767430b2b` | La acepta; cada entrada de la lista recibe su código al bajar a SAP |
| IRPF | `21 %` + `-15 %` | `1568cafb-3ccd-441a-9559-1597553139f4` | La acepta, pero BTP no contempla retenciones |

La retención de IRPF no está contemplada en BTP. El desarrollador ofrece añadir los campos cuando se necesiten. Hoy una retención llega a BTP como una entrada más, con porcentaje negativo (sonda 05). El portal envía la retención como una entrada más, con porcentaje e importe negativos, en la línea y en el desglose de cabecera; el total de la línea resta su cuota. Se reconoce como retención por la categoría fiscal del catálogo o, si no hay impuesto del catálogo, por tener signo contrario a su base. El campo propio de BTP sigue pendiente (ver «Pendiente con el desarrollador de BTP»).

## Abonos

- Cada línea lleva `debitCreditIndicator`: `S` (cargo, por defecto) o `H` (abono). El portal pone `H` si el neto de la línea es negativo y `S` en otro caso (una línea a cero es `S`).
- Los importes van **en positivo**. El signo lo da el indicador, porque así baja a SAP. El portal envía todos los importes, incluidos `invoiceAmount` y los de la cabecera, en valor absoluto.
- `referenceInvoice` lleva el número de la factura original. Solo se usa en abonos. El portal lo toma del número de la factura original que guarda (T-281); vacío si no hay.

## Proveedor, sociedad y consolidación

- `supplierNumber` es el campo `Supplier` del API de Business Partner de SAP. Es optativo: si llega vacío, BTP resuelve el proveedor con `supplierDocument` (CIF) y `supplierName`.
- `companyCode` es optativo: BTP resuelve la sociedad por su CIF (`companyDocument`).
- Una factura de un proveedor extranjero consolidada bajo su proveedor español asociado viaja con los datos de ese proveedor español. Para BTP no hay diferencia entre extranjero y nacional: todo proveedor tiene que existir en SAP. La consolidación no la hace el envío: la hace la acción `ASSOCIATE_TO_SUPPLIER` de la tabla de identificación del motor de reglas, tras la cual la factura copia los datos del maestro del proveedor asociado (nombre, CIF, id externo), y el adaptador envía lo que lleva la factura. Un proveedor sin id externo viaja con `supplierNumber` vacío y BTP lo resuelve por CIF y nombre; el portal no exige que exista en SAP.

## Origen de cada campo en el portal

Cabecera (`InvoiceDTO`):

| Campo | Origen en el portal |
| --- | --- |
| `internalId` | `purchase-invoice-header.id`, para formar la URL de descarga del PDF (T-280) |
| `invoiceDate` | `purchase-invoice-header.invoiceDate` |
| `reference` | `purchase-invoice-header.supplierInvoiceNumber` |
| `supplierNumber` | `business-partner.externalId` del proveedor (o del proveedor español asociado) |
| `supplierDocument` | `purchase-invoice-header.supplierTin` (o el CIF del proveedor español asociado) |
| `supplierName` | `purchase-invoice-header.supplierLegalName` (o el del proveedor español asociado) |
| `invoiceAmount` | `purchase-invoice-header.totalAmount` |
| `referenceInvoice` | número de la factura original del abono (T-281) |
| `companyCode` | `legal-entity.externalId` |
| `companyName` | `purchase-invoice-header.legalEntityLegalName` |
| `companyDocument` | `purchase-invoice-header.legalEntityTin` |
| `companyAddress` | `legal-entity.addressLine1` |
| `companyCity` | `legal-entity.city` |
| `invoiceTaxDTO[]` | `purchase-invoice-tax-breakdown`: `percentage`, `amount`, `base` |
| `clientId`, `clientDocument` | no se envían: BTP no los usa |
| `taxType`, `rate`, `taxAmount`, `validateAmount` | no se envían: BTP los ignora |
| comisiones y descuentos de cabecera (`commission*`, `discount*`, `vat*`, `taxCode*`) | sin origen; no se envían |

En el portal, `reference` va sin espacios iniciales ni finales; `invoiceDate` se arma por concatenación (`<fecha>T00:00:00.000Z`); un texto sin valor viaja como cadena vacía; `taxType`, `rate`, `taxAmount`, `validateAmount`, `clientId`, `clientDocument` y `glAccount` no se construyen nunca.

Línea (`InvoicePositionDTO`):

| Campo | Origen en el portal |
| --- | --- |
| `quantity` | `purchase-invoice-position.quantity` |
| `netAmount` | valor absoluto de `purchase-invoice-position.positionTotal` (neto, sin impuestos) |
| `totalAmount` | valor absoluto de (neto + aportación firmada de cada impuesto: impuesto ordinario con el signo de la línea, retención con el contrario), redondeado a céntimos |
| `description`, `text` | `purchase-invoice-position.description` |
| `assignment` | campo personalizado de línea «localizador» del perfil de IAG7 (T-275, T-276); se lee la clave `locator` del valor personalizado de la línea, y va vacío si no hay valor o no es texto; qué proveedor lo extrae es dato de perfil |
| `pax` | campo personalizado de línea «Nombre del huésped» (clave `guestName`, TEXT); va vacío si no hay valor o no es texto |
| `beginDate` | campo personalizado de línea «Fecha de entrada» (clave `checkInDate`, DATE), como `<fecha>T00:00:00.000Z`; sin valor, el campo no se envía |
| `endDate` | campo personalizado de línea «Fecha de salida» (clave `checkOutDate`, DATE), con el mismo formato; sin valor, el campo no se envía |
| `discountPercent`, `discountAmount` | `purchase-invoice-position.discountPercent` y `discountAmount`, en valor absoluto; son informativos: `netAmount` ya lleva el descuento restado |
| `debitCreditIndicator` | `H` si el neto de la línea es negativo, `S` en otro caso (una línea a cero es `S`); importes en valor absoluto |
| `invoicePositionTaxDTO[]` | `purchase-invoice-position-tax`: `percentage`, `amount`; `netAmount` = `positionTotal` de la línea |
| `glAccount` | no se envía: BTP la determina por su cuenta |
| `comimissionFee`, `comimissionTaxes` | sin origen; no se envían |

El código de agencia no viaja a BTP (no existe en el DTO). Solo sirve en el portal, para reenviar la factura por email.

## PDF de la factura

BTP no guarda los PDF (no tiene DMS ni object store). Pide un servicio del portal: con el id de nuestra factura forma la URL y descarga el PDF, autenticado con OAuth2 *client credentials*.

- T-279 añade el grant *client credentials* al endpoint de token de `o-auth`.
- T-280 añade el endpoint de descarga, protegido con `@Auth` y un permiso propio: `GET …/purchase-invoice-header/download-supplier-document/:id`, que responde 404 sin factura o sin documento, con cabeceras de seguridad y leyendo el fichero en cada petición. Sirve el documento de cualquier factura, no solo las enviadas.
- Nuestro id viaja en `InvoiceDTO.internalId` (`string`, «Id interno para la descarga»), que BTP añadió al contrato el 2026-10-16. Lleva `purchase-invoice-header.id`, el mismo id con el que el endpoint de T-280 localiza la factura.

## División entre producto y `@app/iag7`

| Pieza | Dónde | Responsabilidad |
| --- | --- | --- |
| Puerto «enviar factura» y adaptador vacío | `business-partner-portal` | Cola, idempotencia, estados, acuse en `externalId`, evento de envío confirmado |
| Composición | `@config/business-partner-portal` | Cada instalación elige el adaptador. El producto usa el vacío («envío simulado», T-170) |
| Adaptador BTP | `@app/iag7` | Token de XSUAA, traducción a `InvoiceDTO`, lectura de `StandardResponse` |

`@app/iag7` no entra en el espejo del empaquetador: T-170 lo copia a mano a la aplicación de IAG7.

Configuración: cuatro variables de entorno (URL de factura, URL de token, id y secreto) son obligatorias al arrancar si el adaptador está enlazado; si falta una, el arranque falla nombrándola. El espejo excluye `iag7` (test).

## Tras la confirmación

El job emite el evento de envío confirmado (`…purchaseInvoiceHeader.sentToErp`) que dispara el archivado; `externalId` y la traza `SENT_TO_ERP` se escriben en la misma transacción que pasa la factura a `SENT`.

## Sondas

Todas contra QAS el 2026-10-16, con «PRUEBA AURORA T-158 - NO CONTABILIZAR» en la línea. Token 200 en cada una.

| Sonda | `reference` | Qué mide | HTTP | Tiempo | Respuesta |
| --- | --- | --- | --- | --- | --- |
| 01 | `AURORA-T158-001` | Factura básica, IVA 10 %, sin `taxCode`, `supplierNumber` ni `companyCode` | 200 | 2206 ms | `["8994fd36-807a-400b-98db-d8048c6681df"]`, `null` |
| 02 | `AURORA-T158-001` | El mismo cuerpo que la 01 | 200 | 754 ms | `["8994fd36-807a-400b-98db-d8048c6681df"]`, `null` |
| 03 | `AURORA-T158-003` | 0 % exento | 200 | 754 ms | `["a6d5816a-e800-4c76-9257-bf04ad3f5cbb"]`, `null` |
| 04 | `AURORA-T158-004` | IVA 21 % + recargo 5,2 % en la misma línea | 200 | 635 ms | `["13479563-84ad-4d84-bdc5-2a2767430b2b"]`, `null` |
| 05 | `AURORA-T158-005` | IVA 21 % + IRPF como `-15 %` | 200 | 695 ms | `["1568cafb-3ccd-441a-9559-1597553139f4"]`, `null` |
| 06 | `AURORA-T158-006` | Abono: línea `H`, importes en positivo, `referenceInvoice: AURORA-T158-001` | 200 | 471 ms | `["403bbb2d-be89-46ce-9b7c-4edce6d2572d"]`, `null` |
| 07 | `AURORA-T158-007` | `invoiceAmount: 999` con líneas que suman 110 | 200 | 564 ms | `["2bd46e44-ae2c-4eab-a0e5-cec363f0311f"]`, `null` |

Petición completa de la sonda 01:

```json
[
  {
    "invoiceDate": "2026-10-15T00:00:00.000Z",
    "reference": "AURORA-T158-001",
    "supplierNumber": "",
    "supplierDocument": "B88500376",
    "supplierName": "Maromesa, S.L.U. (Be Casa Rivas Madrid)",
    "invoiceAmount": 110.0,
    "referenceInvoice": "",
    "companyCode": "",
    "companyName": "INTEGRACION AGENCIAS DE VIAJES, S.A.",
    "companyDocument": "A84523505",
    "companyAddress": "C. del Dr. Esquerdo, 136",
    "companyCity": "MADRID",
    "invoicePositionDTO": [
      {
        "assignment": "AURORA-T158-LOC",
        "quantity": 1,
        "netAmount": 100.0,
        "totalAmount": 110.0,
        "description": "PRUEBA AURORA T-158 - NO CONTABILIZAR",
        "text": "PRUEBA AURORA T-158 - NO CONTABILIZAR",
        "beginDate": "2026-10-14T00:00:00.000Z",
        "endDate": "2026-10-15T00:00:00.000Z",
        "pax": "1",
        "debitCreditIndicator": "S",
        "invoicePositionTaxDTO": [{ "taxPercent": 10, "amount": 10.0, "netAmount": 100.0 }]
      }
    ],
    "invoiceTaxDTO": [{ "taxPercent": 10, "amount": 10.0, "netAmount": 100.0 }]
  }
]
```

Respuesta:

```json
{ "content": ["8994fd36-807a-400b-98db-d8048c6681df"], "lstMessage": null }
```

## Pendiente con el desarrollador de BTP

- Los campos para enviar una retención de IRPF, si IAG7 recibe facturas con retención. Mientras tanto el portal envía la retención como entrada negativa (sonda 05).
- La longitud máxima de `pax`. El contrato OpenAPI no la indica y el portal no recorta el nombre del huésped.
- Si SAP admite `beginDate` y `endDate` iguales. El portal copia las fechas que imprime la factura, que pueden coincidir.

El envío del huésped y de las fechas de estancia está en `main` de `iag7-business-partner-portal` desde el 2026-12-15 (PR #36). La sonda 01 ya incluía `pax`, `beginDate` y `endDate` y BTP la aceptó, pero el envío desde el portal con estos datos no se ha probado todavía contra QAS.

Las siete facturas de prueba se pueden borrar en BTP.
