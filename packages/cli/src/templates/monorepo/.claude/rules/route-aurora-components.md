---
paths:
  - "frontend/src/@aurora/components/**"
---

# Estás dentro del catálogo de componentes de la plataforma

Dos skills cubren este directorio y **se eligen por lo que estés haciendo**, no por el fichero:

| Lo que haces | Skill | Modo |
| --- | --- | --- |
| **Autoría**: añadir un componente nuevo, o su `inputs`/`outputs`/comportamiento cambió y su story quedó obsoleta | `frontend/.claude/skills/catalyst-component-story-composer/SKILL.md` | Framework |
| **Consumo**: componer una pantalla con un componente que ya existe, o elegir entre candidatos | `frontend/.claude/skills/catalyst-component-catalog/SKILL.md` | Solution |

Si estás editando un `*.component.ts` de aquí, la story de al lado probablemente queda obsoleta:
eso es autoría, no consumo.

Nota para autoría: el procedimiento del story-composer **arranca leyendo el `.component.ts`** y
acaba escribiendo el `.stories.ts`. El fichero de story es la salida, no el disparador — por eso
esta rule cubre el directorio entero y no solo `*.stories.ts`.

Storybook **no** está instalado: los `*.stories.ts` son documentación TypeScript estructurada.
Importa `Meta`/`StoryObj` del shim local `frontend/src/@aurora/story.types`, nunca de
`@storybook/angular`; y nada de `play` ni de `fn()`.
