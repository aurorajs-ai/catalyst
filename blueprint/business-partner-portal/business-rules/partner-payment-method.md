---
bounded_contexts:
  - business-partner-portal
aggregates:
  - business-partner-portal/partner-payment-method
last_updated: 2026-11-03
keywords:
  - partner payment method
  - forma de pago del partner
  - bank data
  - datos bancarios
  - encrypted
  - cifrado
  - accountNumber
  - routingNumber
  - iban
  - swiftCode
  - write-only
  - solo escritura
  - masked property
  - propiedad enmascarada
paths:
  - backend/src/@app/business-partner-portal/partner-payment-method/**
  - backend/src/@api/business-partner-portal/partner-payment-method/**
  - frontend/src/app/domains/admin/apps/business-partner-portal/partner-payment-method/**
  - backend/test/acceptance/business-partner-portal/partner-payment-method-bank-data-encryption.e2e-spec.ts
  - blueprint/business-partner-portal/partner-payment-method.module.yaml
---

# Reglas de Partner Payment Method

> **Glosario**:
>
> - **Datos bancarios**: las propiedades `accountNumber`, `routingNumber`, `iban` y `swiftCode`
>   de un `partner-payment-method`.
> - **`encrypted`**: tipo de propiedad de la plataforma. Se cifra al escribir con la clave pública
>   OAuth y ninguna lectura de la API lo devuelve. Solo la clave privada OAuth lo descifra.
> - **Solo escritura**: el valor entra por la API, pero nunca sale de ella.

---

## BR-BPP-PARTNER-PAYMENT-METHOD-001 — Los datos bancarios del partner se guardan cifrados y son de solo escritura

| Campo     | Valor      |
| --------- | ---------- |
| Estado    | `active`   |
| Severidad | `blocking` |
| Origen    | T-354      |

### Enunciado

Los cuatro datos bancarios son de tipo `encrypted`: se cifran con `Crypt.encryptWithAuroraPublicKey`
antes de persistir y ninguna lectura de la API (GraphQL o REST, tampoco la relación
`partnerPaymentMethods` de `business-partner`) los devuelve. Un `where`, `order` o `aggregation` sobre
ellos se rechaza (`Errors.MaskedPropertyNotQueryable`). Un update que omite la clave conserva el cifrado
almacenado: el formulario omite el campo vacío en edición, por eso un dato bancario no se puede vaciar
desde el formulario. Hoy ningún consumidor del servidor los descifra.

### Casos exhaustivos

| # | Operación | Dato bancario en la petición | Resultado |
| - | --------- | ---------------------------- | --------- |
| 1 | create | con valor | La columna guarda el cifrado; `Crypt.decryptWithAuroraPrivateKey` devuelve el valor original |
| 2 | find / get / paginate (GraphQL) | cualquiera | Los cuatro campos devuelven `null` |
| 3 | find / get / paginate / create / update (REST) | cualquiera | La respuesta no incluye las cuatro claves |
| 4 | lectura de `business-partner` con la relación `partnerPaymentMethods` | cualquiera | Los cuatro campos devuelven `null` |
| 5 | updateById | clave omitida | El cifrado almacenado queda byte a byte igual |
| 6 | updateById | clave con valor nuevo | La columna guarda un cifrado nuevo que descifra al valor nuevo; los otros tres datos no cambian |
| 7 | formulario, edición | campo vacío | El formulario elimina la clave del payload: se conserva el cifrado almacenado |
| 8 | `where` / `order` / `aggregation` sobre un dato bancario | cualquiera | Rechazo `403` con `Errors.MaskedPropertyNotQueryable` |

### Asunciones a verificar

- **[ASUNCIÓN]**: ningún consumidor del servidor necesita el valor en claro; si aparece uno, el descifrado
  se diseña entonces (la plataforma lo permite con `Crypt.decryptWithAuroraPrivateKey`).
- **[ASUNCIÓN]**: rotar el par de claves OAuth deja los datos cifrados irrecuperables (límite del tipo
  `encrypted`, sin camino de recifrado).

### Implementa

- `blueprint/business-partner-portal/partner-payment-method.module.yaml:69` — `accountNumber`, `routingNumber`
  (`:87`), `iban` (`:93`) y `swiftCode` (`:99`) declarados `type: encrypted`.
- `backend/src/@app/business-partner-portal/partner-payment-method/domain/business-partner-portal-partner-payment-method.field-schema.ts:52`
  — el field schema generado enlaza los cuatro campos con el manejador de tipo `encrypted`, que cifra al
  sanear y devuelve `undefined` al formatear.
- `frontend/src/app/domains/admin/apps/business-partner-portal/partner-payment-method/features/partner-payment-method-form.component.ts:416`
  — en edición, un campo vacío se elimina del payload.

### Tests

- `backend/test/acceptance/business-partner-portal/partner-payment-method-bank-data-encryption.e2e-spec.ts:'persistence: the four columns hold ciphertext that only the private key opens'`
- `backend/test/acceptance/business-partner-portal/partner-payment-method-bank-data-encryption.e2e-spec.ts:'reads never return the four fields'`
- `backend/test/acceptance/business-partner-portal/partner-payment-method-bank-data-encryption.e2e-spec.ts:'update'`
- `backend/test/acceptance/business-partner-portal/partner-payment-method-bank-data-encryption.e2e-spec.ts:'masked-property guard: the encrypted fields are not queryable'`
