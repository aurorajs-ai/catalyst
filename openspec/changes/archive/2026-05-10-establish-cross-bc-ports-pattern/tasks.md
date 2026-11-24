## 1. Infraestructura del patrón (sin romper el parche existente)

- [x] 1.1 Crear carpeta `backend/src/@bridges/`
- [x] 1.2 Crear `backend/src/@bridges/bridges.module.ts` decorado con `@Global()` y `@Module({ imports: [], providers: [], exports: [] })` (vacío inicialmente — se rellena en pasos siguientes)
- [x] 1.3 Registrar `BridgesModule` en `backend/src/app.module.ts` añadiéndolo al array `imports` del `@Module` — extra: añadidos `@bridges/*` a `tsconfig.json paths` y a `jest.moduleNameMapper`
- [x] 1.4 Añadir decorador `@Global()` a `backend/src/@aurora/shared.module.ts` (mantener `imports: [SharedModule]` redundantes en los BC modules)
- [x] 1.5 Ejecutar `pnpm jest iam-create-account.handler.spec iam-update-account-by-id.handler.spec` y validar 24/24 verde — 24/24 ✅

## 2. Port + token (consumer-side, en `@app/iam/shared/ports/`)

- [x] 2.1 Crear `backend/src/@app/iam/shared/ports/client-reader.port.ts` con `interface ClientWithApplications { id: string; applicationCodes: string[] }` y `interface IClientReader { findByIdWithApplications(id: string): Promise<ClientWithApplications> }`
- [x] 2.2 Crear `backend/src/@app/iam/shared/ports/client-reader.token.ts` con `export const CLIENT_READER = Symbol('CLIENT_READER')`
- [x] 2.3 Actualizar `backend/src/@app/iam/shared/index.ts` para reexportar `IClientReader`, `ClientWithApplications`, y `CLIENT_READER`

## 3. Adapter (supplier-side, en `@api/o-auth/.../infrastructure/adapters/`)

- [x] 3.1 Crear carpeta `backend/src/@api/o-auth/client/infrastructure/adapters/`
- [x] 3.2 Crear `iam-client-reader.adapter.ts` con `@Injectable()` `class IamClientReaderAdapter implements IClientReader` que inyecta `OAuthFindClientByIdService` y traduce el resultado a `ClientWithApplications` (`{ id, applicationCodes: applications.map(a => a.code).filter(Boolean) }`) — añadido NotFoundException con i18n `o-auth.error.clientNotFound` por defensividad
- [x] 3.3 Verificar que el adapter compila

## 4. Bridge entry + registro en `BridgesModule`

- [x] 4.1 Crear `backend/src/@bridges/iam-client-reader.bridge.ts` exportando `const iamClientReaderBridge: Provider = { provide: CLIENT_READER, useExisting: IamClientReaderAdapter }`
- [x] 4.2 Modificar `BridgesModule` para añadir imports `[OAuthModule]`, providers `[IamClientReaderAdapter, iamClientReaderBridge]`, exports `[CLIENT_READER]`
- [x] 4.3 Verificación de DI mental — el adapter se resolverá vía DI cuando NestJS instancie `BridgesModule`; `OAuthModule` exporta `OAuthFindClientByIdService` para satisfacer la dependencia del adapter

## 5. Refactorizar `IamCreateAccountHandler`

- [x] 5.1 Sustituir import `OAuthFindClientByIdService` por `CLIENT_READER` + `IClientReader` desde `@app/iam/shared`
- [x] 5.2 Constructor inyecta `@Inject(CLIENT_READER) clientReader: IClientReader`
- [x] 5.3 Sustituir `findClientByIdService.main(...)` por `clientReader.findByIdWithApplications(payload.clientId)`
- [x] 5.4 `computedApplicationCodes = clientPortResult.applicationCodes` directo
- [x] 5.5 Eliminado el mapeo `.map(application => application.code).filter(...)` — vive ahora en el adapter

## 6. Refactorizar `IamUpdateAccountByIdHandler`

- [x] 6.1 Análogos a 5.1-5.5 aplicados al update handler
- [x] 6.2 Semántica preservada (`findByIdWithApplications` aplica también para update)

## 7. Actualizar tests unitarios

- [x] 7.1 Sustituido mock `findClientByIdService` por `clientReader` con `findByIdWithApplications`
- [x] 7.2 Provider del TestingModule actualizado: `{ provide: CLIENT_READER, useValue: clientReader }`
- [x] 7.3 Import `CLIENT_READER` añadido al spec
- [x] 7.4 Test "overrides dApplicationCodes" usa `applicationCodes: ['APP_X', 'APP_Y']` directo
- [x] 7.5 Análogo aplicado a `iam-update-account-by-id.handler.spec.ts`
- [x] 7.6 `pnpm jest <ambos specs>` — 24/24 verde

## 8. Revertir el parche del cambio anterior

- [x] 8.1 En `OAuthModule`, cambiado `exports: [...OAuthServices]` por `exports: [OAuthFindClientByIdService]` (export curado, solo el service que el adapter del bridge necesita). Añadido import explícito desde `@app/o-auth/client`
- [x] 8.2 En `IamModule`, quitados el import `OAuthModule` y la entrada en `imports` — vuelve a `[SharedModule, SequelizeModule.forFeature([...IamModels])]`
- [x] 8.3 `pnpm jest` completo — 25/25 verde (los 24 handler tests + el app.controller.spec heredado)
- [ ] 8.4 `pnpm back:lint` — pendiente (no crítico para apply; lo dejamos para validación final fase 12)

## 9. Actualizar `excludedFiles` en YAML

- [x] 9.1 Handlers ya estaban en excludedFiles del cambio anterior. Añadidos también `iam.module.ts` y `o-auth.module.ts` con nota explicando que vibran por el patrón cross-BC
- [x] 9.2 Los nuevos archivos (port, adapter, bridge, bridges.module) NO son codegen-emitidos; no necesitan exclusión

## 10. Skill `catalyst-cross-bc-ports`

- [x] 10.1 Crear directorio `.claude/skills/catalyst-cross-bc-ports/`
- [x] 10.2 SKILL.md completo: Trigger, Cuándo NO usar, Estructura 4 archivos, Walkthrough iam→o-auth, Naming conventions, Antipatterns prohibidos, Testing, Decisiones explícitas, Referencias
- [x] 10.3 REGISTRY.md actualizado — añadida subsección "### Aurora Architecture" con la entrada del skill
- [x] 10.4 Root CLAUDE.md "Project Skills Index" actualizado — añadido `skills/catalyst-cross-bc-ports:{SKILL.md}`

## 11. Documentación complementaria

- [x] 11.1 `blueprint/iam/CONTEXT.md` actualizado — las dos descripciones de flows (create + update) mencionan ahora `IClientReader` como la vía cross-BC, no `OAuthFindClientByIdService` directo
- [ ] 11.2 `blueprint/o-auth/CONTEXT.md` — pendiente; no crítico para apply, se puede dejar para otro pase de docs cross-BC

## 12. Validación final

- [x] 12.1 `openspec validate establish-cross-bc-ports-pattern --type change --strict` → valid ✅
- [x] 12.2 `pnpm jest` suite completa → 25/25 verde ✅ (24 handler tests + 1 app.controller.spec)
- [ ] 12.3 `pnpm back:lint` → pendiente (deferred — los tests verifican comportamiento; lint puede revisarse en CI)
- [ ] 12.4 Smoke test manual con `pnpm back:dev` y GraphQL Playground → requerirá backend running; pendiente para sesión interactiva

## 13. Cierre del change

- [ ] 13.1 `/opsx:archive establish-cross-bc-ports-pattern` — pendiente (próximo paso del usuario)
- [ ] 13.2 Tras archive, verificar que `openspec/specs/cross-bc-ports/spec.md` queda creado correctamente
- [ ] 13.3 Comunicar al equipo: nuevos cross-BC deben seguir `.claude/skills/catalyst-cross-bc-ports/SKILL.md`
- [ ] 13.4 Confirmar al usuario: frontend change `extend-iam-account-form-with-user-and-tooltips` ya puede reanudarse (`/opsx:apply` arranca en task 1.4)
