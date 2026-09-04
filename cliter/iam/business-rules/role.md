---
bounded_contexts:
  - iam
aggregates:
  - iam/role
last_updated: 2026-09-04
keywords:
  - defaultRedirection
  - redirección predeterminada
  - default redirection
  - landing route
  - ruta de aterrizaje
  - hasHiddenVerticalNavigation
  - navegación vertical oculta
  - vertical navigation
  - sidebar
  - barra lateral
  - materialización de sesión
  - session materialization
  - redirectURL
  - impersonación
  - impersonation
paths:
  - frontend/src/@aurora/modules/authentication/shared/landing-resolver.service.ts
  - frontend/src/@aurora/modules/authentication/shared/resolve-landing-route.ts
  - frontend/src/@aurora/modules/authentication/shared/safe-redirect-path.ts
  - frontend/src/@aurora/modules/authentication/shared/current-account.service.ts
  - frontend/src/app/domains/admin/apps/iam/account/adapters/current-account.adapter.ts
  - frontend/src/app/domains/admin/layout/sidebar/app-sidebar.ts
  - frontend/src/app/domains/auth/sign-in/login-form.ts
  - cliter/iam/role.aurora.yaml
---

# Reglas de IamRole

> **Glosario**:
>
> - **materialización de sesión**: los tres momentos en los que el cliente pasa a operar con una identidad distinta — inicio de sesión local, comienzo de una impersonación y fin de una impersonación. Una recarga de página, un refresco transparente del token y la recuperación desde un guard NO son materializaciones: nunca apartan al usuario de la ruta que pidió.
> - **ruta de aterrizaje**: la ruta a la que el cliente navega al materializar una sesión.
> - **`defaultRedirection`**: campo de `IamRole` con la ruta de aterrizaje que el operador configura para quien tenga ese rol.
> - **`hasHiddenVerticalNavigation`**: campo booleano de `IamRole` que pide que la barra de navegación vertical arranque plegada.
> - **ruta interna**: ruta que empieza por `/` y no es absoluta (`http(s)://`), ni relativa de protocolo (`//host`), ni contiene una barra invertida.
> - **intención de plegado**: señal de un solo uso que el módulo de autenticación emite y que el layout de administración consume y confirma; evita que la capa de framework dependa de la librería de UI.

---

## BR-IAM-ROLE-001 — Precedencia de la ruta de aterrizaje al materializar la sesión

| Campo     | Valor                                                                                 |
| --------- | ------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                              |
| Severidad | `informational`                                                                       |
| Origen    | `openspec/changes/archive/2026-09-04-apply-role-ui-preferences-on-session/proposal.md` |

### Enunciado

Al materializar una sesión, el cliente navega a la primera **ruta interna** válida de esta lista: el
`redirectURL` explícito con el que el guard rebotó al usuario, la `defaultRedirection` del primer rol
de la sesión que tenga un valor no vacío, y la raíz `/`. Un valor que no sea una ruta interna se
ignora y la resolución cae al siguiente escalón; no se rechaza la materialización. La navegación
espera a que la carga de la cuenta termine —con éxito o con error— y como mucho
`LANDING_WAIT_TIMEOUT_MS` (15 s), pasados los cuales navega igualmente sin la preferencia del rol.
Solo se aplica en los tres puntos de materialización; una recarga, un refresco transparente o la
recuperación desde un guard nunca apartan al usuario de la ruta que pidió.

### Casos exhaustivos

| #   | `redirectURL` explícito | `defaultRedirection` del primer rol con valor | Estado de la carga | Ruta de aterrizaje                    |
| --- | ----------------------- | --------------------------------------------- | ------------------ | ------------------------------------- |
| 1   | `/iam/account`          | `/dashboard`                                  | resuelta           | `/iam/account` — el explícito manda   |
| 2   | ausente                 | `/production-planning/production-dashboard`   | resuelta           | la del rol                            |
| 3   | ausente                 | ausente, o ningún rol                         | resuelta           | `/`                                   |
| 4   | `https://evil.com`      | `/dashboard`                                  | resuelta           | la del rol — el externo se ignora     |
| 5   | ausente                 | `https://external-app.com/portal`             | resuelta           | `/` — el externo se ignora            |
| 6   | ausente                 | cadena vacía en un rol, valor en otro         | resuelta           | el valor del rol posterior            |
| 7   | `/iam/account`          | cualquiera                                    | fallida            | `/iam/account` — el fallo no bloquea  |
| 8   | ausente                 | cualquiera                                    | sin resolver 15 s  | `/` — el límite libera la navegación  |

La bandera `hasHiddenVerticalNavigation` no participa en la resolución de la ruta; la gobierna
**BR-IAM-ROLE-002**.

### Implementa

- `frontend/src/@aurora/modules/authentication/shared/resolve-landing-route.ts:24-26` — la
  precedencia, como función pura.
- `frontend/src/@aurora/modules/authentication/shared/safe-redirect-path.ts:17-20` — qué cuenta como
  ruta interna: rechaza `http(s)://`, `//host` y la barra invertida, y exige el `/` inicial.
- `frontend/src/@aurora/modules/authentication/shared/landing-resolver.service.ts:84-153` — `apply()`
  rearma la carga (`:95`), espera con un límite (`:107`) y navega una sola vez (`:153`).
- `frontend/src/app/domains/admin/apps/iam/account/adapters/current-account.adapter.ts:51-53,111-117`
  — expone el primer valor no vacío entre los roles de la cuenta.
- Puntos de materialización: `frontend/src/app/domains/auth/sign-in/login-form.ts:333` (login) y
  `frontend/src/@aurora/modules/authentication/shared/adapters/authentication-aurora-adapter.service.ts:182`
  (ambas transiciones de impersonación).

### Tests

- `frontend/src/@aurora/modules/authentication/shared/resolve-landing-route.spec.ts` — la precedencia
  y cada forma rechazada.
- `frontend/src/@aurora/modules/authentication/shared/safe-redirect-path.spec.ts` — el validador.
- `frontend/src/@aurora/modules/authentication/shared/landing-resolver.service.spec.ts` — la espera,
  el rearme, el límite de tiempo y una sola navegación por materialización.
- `frontend/src/@aurora/modules/authentication/shared/landing-resolver-permission-bounce.spec.ts` —
  una ruta prohibida rebota una única vez.
- `frontend/src/app/domains/auth/sign-in/login-form.spec.ts` — el login delega, y la rama
  `?continue=` no.

### Reglas relacionadas

- Comparte el criterio anti-open-redirect de `BR-OAUTH-AUTHCODE-005` y `BR-OAUTH-HUBSESSION-002`,
  aplicado aquí en cliente y sobre un valor que edita un operador, no un tercero.

---

## BR-IAM-ROLE-002 — La navegación vertical arranca plegada cuando algún rol lo pide

| Campo     | Valor                                                                                 |
| --------- | ------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                              |
| Severidad | `informational`                                                                       |
| Origen    | `openspec/changes/archive/2026-09-04-apply-role-ui-preferences-on-session/proposal.md` |

### Enunciado

Si **algún** rol de la sesión tiene `hasHiddenVerticalNavigation`, la barra de navegación vertical se
pliega **una sola vez** al materializar la sesión. La barra y su disparador siguen renderizados
siempre: el cierre de sesión vive dentro de ella, así que ocultarla dejaría al usuario sin salida.
Después manda el usuario, y su elección persiste en la cookie `sidebar_state`. Un plegado forzado se
deshace en la siguiente materialización que no lo pida, de modo que un rol impersonado no deja
plegada la barra del operador durante los días que vive esa cookie. Un valor nulo o ausente se lee
como `false`. El arranque en frío no aplica la regla: la cookie ya conserva el estado.

### Casos exhaustivos

| #   | Roles de la sesión entrante           | Estado previo de la barra | Resultado                                        |
| --- | ------------------------------------- | ------------------------- | ------------------------------------------------ |
| 1   | alguno con la bandera a `true`        | abierta                   | se pliega una vez; el disparador sigue visible   |
| 2   | ninguno con la bandera, sin plegado previo forzado | cualquiera   | no se toca; manda la cookie del usuario          |
| 3   | banderas `null` o ausentes            | cualquiera                | se leen como `false`; no se toca                 |
| 4   | ninguno con la bandera, tras un plegado forzado | plegada por la regla | se restaura al estado previo al plegado forzado |
| 5   | dos materializaciones seguidas con la bandera | abierta al inicio   | se conserva la primera instantánea, no la ya plegada |
| 6   | recarga de página                     | cualquiera                | no se emite intención; la cookie gobierna        |

### Diagrama de cascada

```
materializacion de sesion
  |
  v
resolvedor (framework, sin dependencia de la libreria de UI)
  |  algun rol con la bandera -> intencion { kind: 'collapse' }
  |  ninguno + hay instantanea -> intencion { kind: 'restore', open }
  |  ninguno + sin instantanea -> sin intencion
  v
layout de administracion (carga diferida, dueño de la barra)
  |  collapse -> guarda el estado actual, confirma, pliega
  |  restore  -> aplica el estado guardado, confirma
  v
cookie sidebar_state (7 dias) <- solo la escribe el propio servicio de la barra
```

### Implementa

- `frontend/src/@aurora/modules/authentication/shared/landing-resolver.service.ts:143-146` — emite
  `collapse` o `restore`; `:93` limpia la intención al entrar en `apply()` para que una intención sin
  consumir no se filtre a otra sesión; `:116-119` guarda la instantánea una sola vez.
- `frontend/src/app/domains/admin/layout/sidebar/app-sidebar.ts:144-153` — el consumidor: guarda,
  confirma y pliega, o restaura y confirma.
- `frontend/src/app/domains/admin/apps/iam/account/adapters/current-account.adapter.ts:55-56,119-122`
  — la unión sobre los roles; `=== true` trata `null` como `false`.

### Tests

- `frontend/src/@aurora/modules/authentication/shared/landing-resolver.service.spec.ts` — la
  intención solo se alza con la bandera, la instantánea se conserva y se limpia, y una intención sin
  consumir no se filtra.
- `frontend/src/app/domains/admin/layout/sidebar/app-sidebar.spec.ts` — el orden del consumidor en
  ambas ramas y el no-op sin intención.
- `frontend/src/app/domains/admin/apps/iam/account/adapters/current-account.adapter.spec.ts` — la
  unión sobre roles y la lectura de `null` como `false`.

### Reglas relacionadas

- Comparte los tres puntos de materialización con `BR-IAM-ROLE-001`, pero es independiente: la barra
  se pliega aunque el rol no aporte ruta de aterrizaje.
