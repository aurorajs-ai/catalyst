---
route: /business-partner-portal/payment-method
---

# Formas de pago

El catálogo de formas de pago recoge las maneras de cobrar o pagar a los partners (transferencia, domiciliación, cheque, tarjeta...). Cada forma indica si sirve para pagar o para cobrar y qué datos exige. Se usa al asignar una forma de pago a un partner o a una factura.

## Consultar el catálogo

Abre **Formas de pago** en el grupo **Maestros** del menú **Portal de Partners**. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra una fila por forma de pago, con su **ID externo**, **Código**, **Nombre**, **Descripción**, **Tipo**, **Dirección**, **Requiere número de cuenta**, **Requiere datos de ruta bancaria**, **Admite pagos recurrentes**, **Orden** y **Activo**. Si no hay ninguna, aparece «No se encontraron formas de pago.».

### Formas de pago que ya trae la aplicación

En una instalación nueva, el catálogo se rellena solo la primera vez que arranca la aplicación, con 17 formas pensadas para España, Portugal e Italia. Después, el catálogo es tuyo: puedes cambiarlas, desactivarlas o añadir otras, y una ampliación futura de la lista por defecto no llega a instalaciones que ya tienen formas de pago.

| Dirección | Formas (Tipo) |
| --- | --- |
| Pago | SEPA credit transfer (Electronic), International wire transfer (Wire), Confirming (Electronic), SEPA direct debit (charged by supplier) (Direct Debit), Cheque / promissory note (Check), Corporate card (Card), Cash (Cash), PayPal (Digital Wallet) |
| Cobro | SEPA direct debit (Direct Debit), SEPA credit transfer (Electronic), International wire transfer (Wire), Ricevuta bancaria (RiBa) (Other), Multibanco reference (Electronic), Cheque / promissory note (Check), Cash (Cash), PayPal (Digital Wallet), Stripe (Other) |

Las que llevan IBAN o cuenta bancaria, como las transferencias y las domiciliaciones, vienen marcadas como **Requiere número de cuenta**; la transferencia internacional marca además **Requiere datos de ruta bancaria**. Las domiciliaciones, PayPal y Stripe de cobro admiten **pagos recurrentes** según el caso. Sus nombres y descripciones están en inglés.

## Crear una forma de pago

1. Pulsa **Nuevo Forma de pago**.
2. Escribe el **Nombre**.
3. Elige el **Tipo**: Electronic, Cash, Check, Card, Wire, Direct Debit, Digital Wallet u Other.
4. Elige la **Dirección**: **Pago** si se usa para pagar a los partners, **Cobro** si se usa para cobrarles. Es obligatoria y no tiene valor por defecto.
5. Si hace falta, escribe un **Código** (debe ser único), una **Descripción** y un **ID externo** para relacionarla con el ERP.
6. Marca **Requiere número de cuenta**, **Requiere datos de ruta bancaria** y **Admite pagos recurrentes** según corresponda. Indican qué datos conviene pedir al asignar la forma de pago a un partner.
7. Escribe en **Orden** la posición en que quieres verla y deja **Activo** si debe poder elegirse.
8. Pulsa **Crear**.

**Nombre**, **Tipo** y **Dirección** son obligatorios. Consulta [Formularios](/manual/general.03-formularios) para el funcionamiento general del formulario. Para editar o eliminar una forma de pago, usa **Abrir menú** en su fila.

## Dónde se usa el catálogo

- Al asignar una forma de pago a un partner, eliges entre las de este catálogo. Consulta [Formas de pago del partner](/manual/business-partner-portal.partner-payment-method).
- Al revisar una factura de compra, la forma de pago solo se ofrece entre las de dirección **Pago**. Consulta [Facturas de compra](/manual/business-partner-portal.purchase-invoice-header).
