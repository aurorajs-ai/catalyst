# Lápidas de iam

> Reglas derogadas de este bounded context. Su identificador no se reutiliza. El texto completo está en
> el historial de git y en el cambio que la derogó.

| ID | Título | Derogada | Cambio | Sucesoras |
| --- | --- | --- | --- | --- |
| BR-IAM-ACCOUNT-001 | `dPermissions` se recalcula en cada emisión de token | 2026-10-02 | openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/ | — |
| BR-IAM-ACCOUNT-002 | El tipo de una cuenta no cambia después de crearla | 2026-10-18 | openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/ | — |
| BR-IAM-ACCOUNT-003 | Las columnas derivadas de cuenta son de solo lectura para el cliente | 2026-10-18 | openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/ | — |
| BR-IAM-ACCOUNT-004 | `dTenants` se recalcula desde la membresía directa y la jerarquía viva, y su ampliación está acotada al alcance EXPANDIDO del llamante | 2026-10-18 | openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/ | BR-IAM-ACCOUNT-015 |
| BR-IAM-ACCOUNT-005 | Una cuenta con `managedBy` informado solo la modifica o borra el módulo que la gestiona | 2026-10-03 | openspec/changes/archive/2026-10-03-add-iam-account-self-service-profile/ | — |
| BR-IAM-ACCOUNT-006 | Desactivar una cuenta o cambiar su contraseña revoca todos sus tokens y sesiones | 2026-10-18 | openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/ | BR-IAM-ACCOUNT-016 |
| BR-IAM-ACCOUNT-008 | Una cuenta con `managedBy` informado solo la modifica o borra el módulo que la gestiona, salvo el titular desde su propio perfil (sucesora de BR-IAM-ACCOUNT-005) | 2026-10-18 | openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/ | — |
| BR-IAM-ROLE-003 | Nadie concede un permiso que no tiene al escribir roles o permisos | 2026-10-20 | openspec/changes/archive/2026-10-20-add-relationship-referential-actions/ | — |
| BR-IAM-TENANT-001 | Un tenant con `managedBy` informado solo lo modifica o borra el módulo que lo gestiona | 2026-10-18 | openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/ | — |
| BR-IAM-USER-001 | Los campos sensibles del usuario se enmascaran en toda lectura y solo se leen crudos server-side vía repositorio | 2026-10-05 | openspec/changes/archive/2026-10-05-add-iam-two-factor-totp/ | — |
| BR-IAM-USER-002 | Los campos sensibles de `IamUser` no son referenciables desde `where`, `order` ni `aggregation`, y su lectura cruda server-side exige una exención explícita | 2026-10-18 | openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/ | — |
| BR-IAM-USER-005 | La foto de perfil es un data URI PNG, JPEG o WebP (nunca SVG) cuyo contenido coincide con el tipo declarado y no supera 64 KB decodificado | 2026-10-18 | openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/ | — |
| BR-IAM-USER-009 | Los campos sensibles del usuario se enmascaran en toda lectura; el secreto TOTP se guarda cifrado y los códigos de recuperación y el reto de inicio de sesión solo como hash (sucesora de BR-IAM-USER-001) | 2026-10-18 | openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/ | — |
