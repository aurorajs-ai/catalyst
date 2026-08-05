# Idiomas (langs)

> Cómo funciona el mecanismo de idiomas de Aurora Catalyst: el catálogo, el panel del admin y las
> traducciones de datos. Documento para desarrolladores; si eres una IA trabajando en este
> mecanismo, lee primero `.claude/skills/catalyst-langs/SKILL.md`.

## Índice

- [Idiomas (langs)](#idiomas-langs)
  - [Índice](#índice)
  - [Idea central](#idea-central)
  - [El catálogo: puerto + dos adaptadores](#el-catálogo-puerto--dos-adaptadores)
    - [Cómo cambiar de adaptador (JSON → tabla o viceversa)](#cómo-cambiar-de-adaptador-json--tabla-o-viceversa)
  - [El panel: `environment.lang`](#el-panel-environmentlang)
    - [Los tres campos](#los-tres-campos)
    - [Cómo se resuelve el panel](#cómo-se-resuelve-el-panel)
    - [Cómo añadir un idioma nuevo al panel](#cómo-añadir-un-idioma-nuevo-al-panel)
  - [¿Qué significa `isActive`?](#qué-significa-isactive)
  - [Traducciones de datos (i18n de contenido)](#traducciones-de-datos-i18n-de-contenido)
  - [Preguntas frecuentes](#preguntas-frecuentes)

---

## Idea central

Todo el sistema de idiomas gira alrededor de una única query GraphQL: `coreGetLangs`. Es el
**catálogo**: la lista de idiomas que el sistema conoce, con su nombre, su bandera, su UUID y su
código ISO 639-2 (`iso6392`, ej. `es`, `en`, `de`).

A partir de ahí, dos cosas distintas consumen ese catálogo con propósitos distintos:

- **El panel** (la SPA de administración) decide QUÉ idiomas del catálogo activa y en qué orden,
  vía la configuración `environment.lang` del build del frontend.
- **Las traducciones de datos** (contenido de negocio traducible, como el nombre de un país en
  varios idiomas) usan el mismo catálogo para saber qué locales son válidos.

La regla que hay que interiorizar: **el `environment` activa, el catálogo describe.** El catálogo
nunca decide por sí solo qué idiomas ve el usuario del panel; solo aporta los metadatos (nombre,
bandera) de los idiomas que el `environment` ya eligió.

---

## El catálogo: puerto + dos adaptadores

`coreGetLangs` está respaldado por un **puerto** (una interfaz abstracta, en el sentido de
arquitectura hexagonal: define QUÉ se puede pedir — "dame los idiomas" — sin decir CÓMO se obtienen).
Ese puerto se llama `CoreGetLangsService` (y su hermano `CoreGetFallbackLangService`, para resolver
un único idioma por defecto) y viene del framework (`@aurorajs.dev/core-back`), no de este
repositorio.

Dos implementaciones concretas ("adaptadores", en el mismo vocabulario) satisfacen ese puerto:

| Adaptador | Fuente de datos | Fichero |
| --- | --- | --- |
| **JSON** (por defecto) | Array hardcodeado en código | `backend/src/@aurora/modules/lang/core-langs.ts` |
| **Tabla** | Tabla `common_lang` en PostgreSQL (bounded context `common`, generado con el CLI) | `backend/src/@app/common/lang/infrastructure/common-get-langs-from-table.service.ts` |

Los dos devuelven exactamente la misma forma de dato (`CoreLang`: `id`, `name`, `iso6392`, `dir`,
`sort`, `isActive`, …), así que para cualquier consumidor de `coreGetLangs` es indistinguible cuál
de los dos está respondiendo.

**¿Por qué dos?** El adaptador JSON no necesita base de datos — sirve para un proyecto nuevo que
aún no tiene el bounded context `common` instalado. El adaptador tabla permite gestionar el
catálogo desde el panel (crear/editar idiomas vía UI, en vez de tocar código y desplegar).

### Cómo cambiar de adaptador (JSON → tabla o viceversa)

El swap es **un único fichero, editado a mano**: `backend/src/@config/lang/lang.providers.ts`.

```ts
export const langProviderBindings: Provider[] = [
  { provide: CoreGetLangsService, useClass: CoreGetLangsFromJsonService },
  { provide: CoreGetFallbackLangService, useClass: CoreGetFallbackLangFromJsonService },
];
```

Para pasar al adaptador tabla, se sustituyen los imports y los `useClass` por
`CommonGetLangsFromTableService` / `CommonGetFallbackLangFromTableService` (de
`@app/common/lang`). Nada más cambia: ni el módulo del bounded context `common`, ni los
consumidores de `coreGetLangs`.

**Por qué no es un `.env` o una variable de entorno**: la elección de adaptador es una decisión de
proyecto, no algo que deba poder cambiarse en producción sin pasar por una revisión de código. Si
fuera un flag de entorno, alguien podría activar el adaptador tabla sin que el bounded context
`common` esté instalado ni sembrado — un estado roto invisible en el diff. Editando el fichero, el
cambio de adaptador queda documentado en un commit y revisado en un pull request.

**Antes de activar el adaptador tabla**, la tabla `common_lang` tiene que estar sembrada (ver
siguiente sección). Si está vacía, el adaptador lanza un error explícito al arrancar en vez de
fallar en silencio o caer de vuelta al JSON.

**El seed preserva los UUIDs del JSON.** El seed de `CommonLang`
(`backend/src/@app/common/shared/services/common-lang.seeder.ts`) inserta los 5 idiomas con los
mismos identificadores (UUID), nombres y metadatos que ya tiene `core-langs.ts`. Esto importa
porque `IamUser.langId` (el idioma preferido de cada usuario) ya guarda esos UUIDs en producción, y
no hay una foreign key física que lo proteja — si el seed generara UUIDs nuevos, cada usuario con
un idioma configurado quedaría con una referencia a un UUID inexistente, en silencio.

---

## El panel: `environment.lang`

El panel (SPA de administración) NO lee el catálogo directamente para decidir qué idiomas mostrar
en el selector. Lee la configuración `lang` de su fichero de entorno
(`frontend/src/environments/environment.*.ts`, tipado en `environment.type.ts`).

### Los tres campos

```ts
lang: {
  base: string;      // idioma PRINCIPAL de datos
  fallback: string;  // idioma por defecto del FRONTEND
  langs: string[];   // universo de idiomas de la instalación
}
```

| Campo | Qué gobierna | Ejemplo de uso |
| --- | --- | --- |
| `langs` | El universo de idiomas que esta instalación ofrece: el selector del panel (switcher) y las banderas de gestión de traducciones de datos. El ORDEN del array es el orden en que aparecen en el selector. | `['es', 'en']` → el switcher muestra español e inglés, en ese orden |
| `fallback` | El idioma por defecto de la interfaz: con qué arranca el panel, qué se muestra si falta una clave de traducción, y las pantallas antes de iniciar sesión (login). | `'es'` → si un usuario nuevo entra sin preferencia, ve la interfaz en español |
| `base` | El idioma PRINCIPAL de los DATOS (no de la interfaz). Es la traducción "de referencia" de un registro traducible — la que no se puede borrar y siempre se edita completa. **No interviene en el selector del panel ni en Transloco.** | Un país tiene su nombre en `base` como la versión canónica; las demás son traducciones opcionales |

`fallback` y `base` casi siempre coinciden (normalmente ambos son `'es'`), pero son conceptos
distintos: uno gobierna la INTERFAZ, el otro gobierna los DATOS. No los confundas ni los fusiones
aunque hoy tengan el mismo valor — en un despliegue distinto podrían divergir (por ejemplo, un panel
en inglés para datos cuyo idioma canónico sigue siendo el español).

### Cómo se resuelve el panel

El único punto del código que cruza `environment.lang.langs` con el catálogo es el `computed`
`panel` de `LangService` (`frontend/src/@aurora/modules/lang/lang.service.ts`):

```ts
readonly panel = computed<CoreLang[]>(() => {
  const catalog = this._langs();
  return environment.lang.langs
    .map((iso6392) => catalog.find((lang) => lang.iso6392 === iso6392))
    .filter((lang): lang is CoreLang => lang !== undefined);
});
```

Tres reglas importantes, todas encapsuladas aquí (ningún otro sitio del código las repite):

1. **No hay filtro por `isActive`.** Un idioma marcado inactivo en el catálogo igualmente aparece
   en el panel si está en `environment.lang.langs` — quien activa un idioma para el panel es el
   fichero de entorno, no el catálogo.
2. **El orden es el orden del array `langs`**, no el `sort` del catálogo. Si quieres reordenar el
   switcher, editas `environment.lang.langs`; no hace falta tocar la base de datos.
3. **Un idioma en `langs` sin entrada correspondiente en el catálogo se omite.** No hay nombre ni
   bandera con los que pintarlo, así que simplemente no aparece — no es un error, es el
   comportamiento esperado.

El switcher del toolbar (`site-header.ts`) y el selector de idioma del formulario de cuenta de
usuario (`account.resolvers.ts`) consumen `panel`. Si necesitas la lista de idiomas en un
componente nuevo, usa `panel` — no reimplementes el cruce.

### Cómo añadir un idioma nuevo al panel

Cuatro pasos, en este orden:

1. **Que el idioma exista en el catálogo.** Si usas el adaptador JSON, añádelo a `coreLangs`
   (`backend/src/@aurora/modules/lang/core-langs.ts`) con un UUID propio. Si usas el adaptador
   tabla, créalo desde la UI de gestión del bounded context `common` (o mediante el seed, si aún no
   hay UI).
2. **Añadir su código `iso6392` a `environment.lang.langs`** en el fichero de entorno
   correspondiente (`environment.ts`, `environment.local.ts`, etc.).
3. **Crear su fichero de traducciones**: `frontend/public/i18n/<iso6392>.json`. Este paso es
   OBLIGATORIO y no lo valida el código — los ficheros de `public/i18n/` son assets del build; si
   activas un idioma en `environment.lang.langs` sin su JSON, el switcher lo ofrece pero la
   interfaz no tiene traducciones para él. La responsabilidad de mantener sincronizados
   `environment.lang.langs` y los ficheros `public/i18n/*.json` es del desarrollador que añade el
   idioma.
4. **Registrar su bandera en `langFlagIcons`**
   (`frontend/src/@aurora/modules/lang/lang-flag-icons.ts`). El campo `image` del catálogo guarda
   el código de bandera del idioma (`'es'`, `'us'`, …) y la UI lo resuelve contra los iconos de
   `@ng-icons/flag-icons` registrados en ese mapa. Los iconos de ng-icons se importan en tiempo de
   build (no hay import dinámico posible), así que la bandera nueva se añade al mapa en el mismo
   PR. Si falta, no hay error: la UI cae al nombre del idioma como texto.

Si te saltas el paso 3, no hay ningún aviso en tiempo de compilación ni en tiempo de ejecución —
simplemente el idioma se muestra con claves de traducción rotas o vacías. Verifícalo manualmente
tras añadir un idioma.

---

## ¿Qué significa `isActive`?

El campo `isActive` del catálogo (`CoreLang.isActive`) YA NO decide qué idiomas ve el panel — esa
responsabilidad es de `environment.lang.langs` (ver arriba). Lo único que sigue leyendo `isActive`
hoy es la validación de traducciones de datos en el backend
(`CoreI18nEmbeddedService.assertActiveLocales`, de `@aurorajs.dev/core-back`, inyectado por los
handlers de create/update generados — por ejemplo los de `tools/custom-field-option`): rechaza una
traducción cuyo locale no esté entre los idiomas activos del catálogo, resolviendo el catálogo a
través del mismo puerto `CoreGetLangsService`.

El backend no puede leer `environment.lang.langs` directamente — es una configuración del build del
frontend, no algo accesible desde el servidor. Por eso `isActive` sigue existiendo como el único
mecanismo server-side de validar qué locales son aceptables para datos. Este es un punto **todavía
abierto** en el diseño del sistema (ver `openspec/changes/centralize-langs/design.md`, sección "Open
Questions"): a futuro puede convertirse en la convención "`environment.lang.langs` debe ser
subconjunto del catálogo activo", cambiar la fuente de validación, o retirarse. Si te encuentras con
un idioma que está en `environment.lang.langs` pero inactivo en el catálogo, no es necesariamente
un bug — es un caso conocido y sin resolver todavía.

---

## Traducciones de datos (i18n de contenido)

Además del idioma de la interfaz, algunos agregados de negocio tienen campos traducibles (por
ejemplo, el nombre de un país). Existen dos estrategias, elegidas a nivel de agregado en su YAML:

- **`embedded`** (por defecto): las traducciones viven en la misma fila, en columnas jsonb —
  `<campo>_i18n` (mapa `locale → valor`) y `<campo>_i18n_search_text` (texto concatenado de todos
  los locales, para búsquedas). Adecuado para agregados pequeños con pocos campos traducibles.
- **`table`**: las traducciones viven en una tabla companion `<agregado>_i18n`, con su propia fila
  por idioma, clave foránea al agregado padre y un idioma (`langId`) por fila. Adecuado para
  agregados con muchos campos traducibles o donde conviene tratar cada traducción como una entidad
  propia.

Estas dos estrategias las genera (o generará) `aurora-catalyst-cli` a partir del YAML del agregado
— este repositorio no implementa el generador, solo lo consume. Si necesitas los detalles del
contrato de generación (nombres de columna exactos, comportamiento de borrado en cascada, contrato
de UI de gestión de traducciones), consulta
`openspec/changes/centralize-langs/design.md` (decisiones D5, D6 y D7) y, cuando exista, el briefing
en `openspec/changes/centralize-langs/briefings/aurora-catalyst-cli.md`.

Un ejemplo funcionando hoy de la estrategia `embedded` es `tools/custom-field-option`: sus handlers
de create/update inyectan `CoreI18nEmbeddedService` (`@aurorajs.dev/core-back`), que valida locales
activos, calcula `translatedLocales` (la unión de los locales presentes en cualquier campo
traducible de la fila) y el texto de búsqueda concatenado. Ya no hace falta un servicio de i18n
escrito a mano por agregado — el framework lo resuelve a través del mismo puerto
`CoreGetLangsService`.

---

## Preguntas frecuentes

**¿Por qué no hay una única lista de idiomas en un sitio?**
Porque "idioma" significa cosas distintas según quién pregunta: el catálogo dice qué idiomas EXISTEN
en el sistema (con nombre y bandera); `environment.lang.langs` dice cuáles ACTIVA esta instalación
concreta para su panel; `isActive` (en desuso parcial, ver arriba) todavía condiciona qué locales
son válidos para datos. Fusionarlos en una sola lista perdería la distinción entre "existe" y
"está activo aquí".

**Cambié `environment.lang.langs` y no veo el idioma nuevo en el switcher.**
Revisa, en este orden: (1) que el `iso6392` exista en el catálogo (consulta `coreGetLangs` o revisa
`core-langs.ts` / la tabla `common_lang`), (2) que el fichero
`frontend/public/i18n/<iso6392>.json` exista, (3) que hayas editado el fichero de entorno correcto
(local vs el que realmente sirve tu build).

**¿Puedo activar el adaptador tabla sin sembrar `common_lang` primero?**
No — el adaptador lanza un error explícito al arrancar si la tabla está vacía. Siembra primero
(el seed corre automáticamente al arrancar el backend si el bounded context `common` está
instalado), verifica que `common_lang` tiene filas, y solo entonces cambia el `useClass` en
`lang.providers.ts`.

**¿`base` y `fallback` pueden ser distintos?**
Sí, y es un caso válido: un panel en un idioma (`fallback`) gestionando datos cuyo idioma
canónico es otro (`base`). Hoy en los entornos de este repositorio ambos coinciden, pero el código
no asume que sea así.
