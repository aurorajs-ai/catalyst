# Lápidas de hub

> Reglas derogadas de este bounded context. Su identificador no se reutiliza. El texto completo está en
> el historial de git y en el cambio que la derogó.

| ID | Título | Derogada | Cambio | Sucesoras |
| --- | --- | --- | --- | --- |
| BR-HUB-APP-ACCOUNT-003 | Alternar el favorito resetea el `sort` personal al cambiar de grupo | 2026-06-25 | openspec/changes/archive/2026-06-25-add-hub-launchpad-personalization/ | — |
| BR-HUB-APP-001 | Provisión OAuth atómica al registrar un HubApp | 2026-06-11 | openspec/changes/archive/2026-06-11-add-hub-per-app-access-permission/ | BR-HUB-APP-009 |
| BR-HUB-APP-002 | El create-app del HUB es el único dueño de la provisión OAuth de satélites | 2026-06-11 | openspec/changes/archive/2026-06-11-add-hub-app-deprovisioning/ | BR-HUB-APP-006 |
| BR-HUB-APP-004 | El launchpad y los endpoints de preferencias requieren `hub.launchpad.access` | 2026-12-01 | T-457 | BR-HUB-APP-019 |
| BR-HUB-APP-005 | El input de `reorder-apps` está acotado: máx 200 entradas, sin duplicados, UUIDs válidos | 2026-06-25 | openspec/changes/archive/2026-06-25-add-hub-launchpad-personalization/ | — |
| BR-HUB-APP-007 | Deprovisión OAuth atómica al borrar un HubApp | 2026-06-11 | openspec/changes/archive/2026-06-11-add-hub-per-app-access-permission/ | BR-HUB-APP-010 |
| BR-HUB-APP-009 | Provisión atómica de siete escrituras al registrar un HubApp (con guard de colisión) | 2026-06-12 | `b3655edbb` | BR-HUB-APP-014 |
| BR-HUB-APP-010 | Deprovisión atómica ampliada al borrar un HubApp (con eliminación IAM) | 2026-06-12 | `b3655edbb` | BR-HUB-APP-015 |
| BR-HUB-APP-011 | Filtro de visibilidad server-side del launchpad por `<code>.access` | 2026-06-12 | `b3655edbb` | BR-HUB-APP-016 |
| BR-HUB-APP-012 | El `code` es el namespace: charset estricto y unicidad forzada en registro | 2026-06-12 | `b3655edbb` | BR-HUB-APP-017 |
