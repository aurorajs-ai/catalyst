## ADDED Requirements

### Requirement: `secret` type handler — masked-on-read, verbatim-persisted scalar

El registro `typeHandlers` SHALL exponer una entrada `secret` (`SecretTypeHandler`) para campos que
deben persistirse de forma bidireccional (legibles server-side, p. ej. para HMAC de TOTP RFC 6238)
pero NUNCA devolverse en una respuesta de lectura.

`SecretTypeHandler.validate` SHALL ser un espejo byte-a-byte de `VarcharTypeHandler.validate`:
passthrough cuando `nullable` y el valor es `null`/`undefined`, `typeof value !== 'string'` lanza
error, `maxLength` excedido lanza error, y un `rules.minLength` OPCIONAL (sin piso implícito — a
diferencia de `PasswordTypeHandler`, que impone `minLength ?? 8`).

`SecretTypeHandler` SHALL NO definir método `sanitize`. La ausencia del método ES el contrato: el
valor se persiste exactamente como se escribió, sin transformación (a diferencia de
`PasswordTypeHandler.sanitize`, que aplica un hash bcrypt de una sola vía).

`SecretTypeHandler.format()` SHALL retornar `undefined` incondicionalmente, para cualquier input
(string, `null`, `undefined`), idéntico a `PasswordTypeHandler.format`.

#### Scenario: Secret validate mirrors varchar (no implicit minLength floor)

- **WHEN** `SecretTypeHandler.validate('ab')` se invoca sin `rules.minLength`
- **THEN** no lanza error (a diferencia de `PasswordTypeHandler.validate`, que impondría un mínimo de 8 caracteres)

#### Scenario: Secret validate enforces maxLength like varchar

- **WHEN** `SecretTypeHandler.validate(value, { maxLength: 255 })` se invoca con un `value` de más de 255 caracteres
- **THEN** lanza un error mencionando `max length is 255`

#### Scenario: sanitizeRecord persists a secret verbatim while a password in the same payload is transformed

- **WHEN** `sanitizeRecord` procesa un payload `{ twoFactorAuthenticationSecret: 'JBSWY3DPEHPK3PXP', password: 'super-secret' }` contra un schema que declara ambos campos
- **THEN** el resultado tiene `twoFactorAuthenticationSecret` byte-idéntico al valor de entrada
- **AND** `password` NO es igual al valor de entrada (fue hasheado)

#### Scenario: formatRecord masks a secret field, mirroring password

- **WHEN** `formatRecord` procesa un record `{ id: 'u1', twoFactorAuthenticationSecret: 'JBSWY3DPEHPK3PXP' }` contra un schema con `{ name: 'twoFactorAuthenticationSecret', type: 'secret' }`
- **THEN** el resultado tiene `twoFactorAuthenticationSecret: undefined` y `id` sin cambios

#### Scenario: Nested secret is masked through relation recursion

- **WHEN** `formatRecord` procesa `{ id: 'a1', user: { id: 'u1', rememberToken: 'RAW-TOKEN-VALUE' } }` contra un schema donde `user` es una entry `relation cardinality: 'one'` cuyo target declara `{ name: 'rememberToken', type: 'secret' }`
- **THEN** el resultado anidado tiene `rememberToken: undefined`, aplicando la misma recursión ya usada para enmascarar `password` anidados
