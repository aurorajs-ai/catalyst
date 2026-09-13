## MODIFIED Requirements

### Requirement: Import path derivation and deduplication

Por cada aggregate target referenciado por una entry `relation`, el fichero generado SHALL incluir un import top-level `import { <AggregateName>FieldSchema } from '@app/<modulePath>/domain';` — el **sub-barrel público `domain`** del módulo destino, NUNCA su barrel raíz `@app/<modulePath>`. El barrel raíz se ejecuta ENTERO en runtime y arrastra los services, handlers, repository y tabla del módulo destino al grafo del importador; cuando dos módulos se relacionan entre sí eso cierra una arista barrel-a-barrel y un ciclo en el grafo de módulos. El sub-barrel `domain` es superficie pública acotada (caso 2 de `HR-BARRELS-004`, la misma forma que `HR-MODGRAPH-001` obliga a usar en `@aurora/modules/authentication/domain/ports`), no un deep-path a un fichero de implementación (caso 3, prohibido). Los imports SHALL deduplicarse: si dos entries `relation` del mismo fichero apuntan al mismo aggregate, el import aparece una sola vez. La deduplicación y el orden alfabético SHALL delegarse al helper estándar `it.gen.importManager()`.

Los imports SHALL ser `import` normales (no `import type`) porque el thunk `target: () => Schema` necesita la referencia runtime. El thunk NO cambia: su pereza nunca fue el problema — lo eager es el especificador del import, no la referencia de valor.

El generador NO SHALL condicionar la forma emitida a la existencia previa del `domain/index.ts` del destino: todo módulo que emite un `*.field-schema.ts` emite también ese sub-barrel, así que el destino de una entry `relation` siempre lo tiene. Un destino sin `domain/index.ts` es un defecto de generación del módulo destino, no un caso a degradar al barrel raíz.

#### Scenario: Single target generates single import

- **WHEN** un aggregate tiene una sola entry `relation` apuntando a `IamUser`
- **THEN** el fichero contiene una línea `import { IamUserFieldSchema } from '@app/iam/user/domain';`

#### Scenario: Root module barrel is never emitted for a relation target

- **WHEN** el generador emite los imports de un fichero con al menos una entry `relation`
- **THEN** ningún import del fichero tiene la forma `from '@app/<bc>/<module>'` sin el sufijo `/domain`

#### Scenario: Multiple entries to same target dedupe imports

- **WHEN** un aggregate tiene dos entries `relation` apuntando ambas a `IamAccount` (p. ej. `owner` y `assignee`)
- **THEN** el fichero contiene exactamente un import de `IamAccountFieldSchema`, con specifier `@app/iam/account/domain`

#### Scenario: Type-only import not used

- **WHEN** el generador emite un import para un target de relación
- **THEN** el import es `import { X } from '...'`, NO `import type { X } from '...'`
