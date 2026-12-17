# Spec Delta

## MODIFIED Requirements

### Requirement: Resolvers y controllers propagan currentAccount al handler

Los resolvers `IamCreateAccountResolver` e `IamUpdateAccountByIdResolver` MUST decorar el parámetro `currentAccount` con `@CurrentAccount()` del paquete `@aurorajs.dev/core-back` y propagarlo al handler como segundo parámetro de `main()`, antes de `handlerMeta`. Los controllers REST equivalentes están retirados junto con el CRUD REST de `iam/account`.

#### Scenario: Resolver pasa currentAccount al handler

- **WHEN** un cliente autenticado invoca la mutación `iamCreateAccount`
- **THEN** el resolver llama a `handler.main(payload, currentAccount, { timezone })`, sin metadatos de auditoría: la auditoría la registra el repositorio con la identidad del contexto de petición

#### Scenario: Sin autenticación no llega al handler

- **WHEN** un cliente sin token invoca la mutación
- **THEN** el guard `AuthenticationJwtGuard` rechaza la petición antes de llegar al handler
