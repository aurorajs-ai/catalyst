---
scope: project
bounded_contexts: []
last_updated: 2026-09-16
keywords:
  - artefacto generado
  - generated artifact
  - salida compilada
  - compiled output
  - dist versionado
  - tracked dist
  - puerta de deriva
  - drift gate
  - espejo del packager
  - packager mirror
  - prepare on install
paths:
  - scripts/packager/**
  - scripts/rebuild-core-packages.sh
---

# Artefactos generados: seguidos con puerta, o no seguidos

> **Glosario**:
>
> - **Artefacto generado**: cualquier fichero que una herramienta produce a partir de otro fichero
>   del repositorio — salida de `tsc`, de `ng-packagr`, de `scripts/packager/publish.mjs`.
> - **Seguido**: presente en el índice de git (`git ls-files` lo lista), con historial propio.
> - **Puerta de deriva**: un paso de CI que REGENERA el artefacto y exige que
>   `git status --porcelain` salga vacío sobre su ruta.
> - **Consumidor externo**: algo que necesita el artefacto sin poder construirlo, por no tener las
>   dependencias de desarrollo a mano.

Esta regla NO habla de los ficheros con cabecera `@aurora-catalyst-generated` bajo `@app`/`@api`:
esos son editables a mano y los reconcilia `.origin` — ver **HR-CODEGEN-001**. Aquí se trata de
salida que nadie edita, solo se produce.

> **Límite de la búsqueda `byPath`**: el esquema del catálogo solo admite rutas bajo
> `backend|frontend|blueprint|scripts|docs` (`docs/_catalog-schema-base.json`), así que
> `packages/**`, `.github/workflows/**` y los `.gitignore` NO se pueden declarar aquí aunque la
> regla los gobierne. Se llega a esta regla por `byKeyword` (`dist versionado`, `tracked dist`,
> `puerta de deriva`, `artefacto generado`), no por la ruta del fichero que estés tocando.

---

## HR-ARTIFACTS-001 — Un artefacto generado no se versiona sin puerta de deriva

| Campo     | Valor                                                                                                   |
| --------- | ------------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                                |
| Severidad | `informational`                                                                                         |
| Origen    | sesión 2026-09-16: 816 ficheros de `packages/core-back/dist` seguidos sin puerta; PR #234 los desindexa |

### Enunciado

Un artefacto generado está en UNO de dos estados, y el tercero está prohibido:

1. **No seguido.** Es el estado por defecto. Lo produce la instalación (`"prepare": "pnpm run build"`
   del propio paquete) o un paso de build bajo demanda. Su ruta está en un `.gitignore` que se
   cumple de verdad.
2. **Seguido CON puerta de deriva.** Solo cuando un consumidor externo lo necesita sin poder
   construirlo. Entonces CI regenera el artefacto en cada pull request y falla si queda alguna
   diferencia.

**Prohibido: seguido SIN puerta.** Son dos copias de la misma cosa dentro de git y nada que
compruebe que siguen coincidiendo. La deriva no avisa: aparece como un error de tipos en el
consumidor sobre un símbolo que está a la vista en el código fuente.

Un `.gitignore` NO es la puerta, ni prueba el estado 1. Git no desindexa lo que ya estaba dentro
cuando se escribió la regla, así que una ruta puede estar ignorada y seguida a la vez, durante años,
sin que nada lo señale. El estado se comprueba con `git ls-files <ruta> | wc -l`, nunca leyendo el
`.gitignore`.

### Casos exhaustivos

| #   | Situación                                                                                          | ¿Permitido? | Acción correcta                                                                                                                                                              |
| --- | -------------------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Salida de build de un paquete del workspace que solo consumen este repo, CI y los slots             | NO seguirla | Dejar que el `prepare` del paquete la produzca en cada `pnpm install`. Es el caso de `packages/core-back/dist` y `packages/core-front/dist`.                                    |
| 2   | Espejo que un consumidor externo lee sin construir nada                                             | SÍ, con puerta | Seguirlo Y añadir el paso de CI que lo regenera y exige `git status --porcelain` vacío. Es el caso de `packages/cli/src/templates/{backend,frontend,monorepo}`.               |
| 3   | Seguir un artefacto "para que no haya que construirlo" sin añadir puerta                            | **NO**      | O se justifica un consumidor externo y se añade la puerta, o no se sigue. La comodidad no es una de las dos condiciones.                                                       |
| 4   | Añadir la ruta al `.gitignore` y dar por hecho que ya no se versiona                                | **NO**      | Medir con `git ls-files`. Si devuelve ficheros, hace falta además `git rm -r --cached <ruta>`.                                                                                  |
| 5   | Desindexar un artefacto que los consumidores resuelven en tiempo de ejecución                        | SÍ, con red | El commit BORRA esos ficheros del disco de todo el mundo sin tocar ninguna fuente. Hace falta que algo los reconstruya al traerlo — en este repo, `scripts/rebuild-core-packages.sh` desde `post-merge`/`post-checkout`. |
| 6   | Añadir una puerta de deriva que corra fuera de pull request                                          | **NO**      | Las puertas de este repositorio corren en PR. Una comprobación posterior al merge deja una ventana en la que `main` ya está derivada, y nadie sabría leerla cuando falle.      |

### Anchor patterns

Un futuro guard debe vigilar:

- Una ruta que aparezca a la vez en un `.gitignore` y en `git ls-files`. Es el estado prohibido, y es
  silencioso: así estuvieron los 816 ficheros de `packages/core-back/dist`.
- Un pull request que añada salida de build al índice sin tocar `.github/workflows/`. Seguir sin
  puerta.
- Una propuesta que resuelva una deriva construyendo en `main` después del merge, o con un bot que
  empuje el artefacto regenerado. Caso 6.
- Un `git rm -r --cached` sobre un artefacto que se resuelve en tiempo de ejecución, sin nada que lo
  reconstruya al hacer `pull`. Caso 5.

### Reglas relacionadas

- **HR-CODEGEN-001** — el otro sentido de "generado": ficheros con cabecera
  `@aurora-catalyst-generated` que SÍ se editan a mano y reconcilia `.origin`. Esta regla no los
  gobierna.
- **HR-DOCS-001** — misma familia de disciplina: un artefacto con un sitio declarado y una
  comprobación que lo sostiene.
