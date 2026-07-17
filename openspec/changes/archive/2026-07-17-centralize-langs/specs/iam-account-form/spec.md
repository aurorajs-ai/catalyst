# iam-account-form (delta)

## ADDED Requirements

### Requirement: Language preference options restricted to panel languages

El selector de idioma del usuario (`user.langId`) SHALL ofrecer únicamente los idiomas del computed `panel` de `LangService` (`environment.lang.langs` resuelto contra el catálogo por `iso6392`, sin gate de `isActive`), porque la preferencia de panel de un usuario solo puede ser un idioma que el panel realmente sirve. El valor persistido sigue siendo el `id` (UUID) del idioma en el catálogo.

#### Scenario: Opciones del selector limitadas al panel

- **WHEN** el catálogo contiene `es`, `en` y `fr`, y `environment.lang.langs = ['es', 'en']`
- **THEN** el selector de idioma del formulario de Account ofrece solo `es` y `en`, con nombre y bandera del catálogo

#### Scenario: La preferencia persiste el UUID del catálogo

- **WHEN** el usuario selecciona un idioma y guarda el formulario
- **THEN** el payload lleva en `user.langId` el `id` (UUID) de ese idioma tal como lo sirve `coreGetLangs`
