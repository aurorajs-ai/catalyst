# Aurora Catalyst — Brief de capacidades para estimación

Este documento describe qué proporciona la plataforma Aurora Catalyst **ya construido**, para
estimar proyectos con precisión. La regla central: cada requisito del cliente cae en uno de tres
buckets de coste — **generado** (coste ≈ horas), **plataforma** (coste ≈ configuración) o
**custom** (coste real de desarrollo). Estimar sin esta clasificación produce errores en ambas
direcciones: presupuestar como desarrollo desde cero lo que el generador emite en minutos, o
asumir gratis lo que en realidad es lógica de negocio a medida.

## Cómo usar este documento

1. Lee el PRD / requisitos del cliente.
2. Descompón cada requisito en piezas: entidades CRUD, APIs, pantallas, informes, integraciones, flujos.
3. Clasifica cada pieza en bucket A (generado), B (plataforma) o C (custom) usando las secciones siguientes.
4. Aplica la tabla de calibración del final; el esfuerzo del proyecto es la suma del bucket C más los ajustes de A y B.
5. Revisa los "Avisos para no estimar mal" antes de cerrar la cifra.

## Qué es Aurora Catalyst

Plataforma de desarrollo de aplicaciones de gestión empresarial: un **CLI generador de código**
(schema-first: el modelo de dominio se declara en YAML y el CLI genera backend y frontend
completos) más un **conjunto de módulos de plataforma** listos para usar (identidad, seguridad,
reporting, colas, integración SAP…). El código generado es código real del proyecto — editable,
regenerable y reconciliable — no una caja negra.

| Capa | Stack |
| --- | --- |
| Backend | NestJS 12, Drizzle ORM, PostgreSQL, GraphQL + REST, Vitest/Supertest |
| Frontend | Angular (standalone, signals), Spartan UI, Tailwind 4, Apollo GraphQL, TanStack Table |
| Arquitectura | Hexagonal / DDD por bounded contexts; monorepo pnpm |
| Infra | SOPS (secretos), despliegue por ramas de entorno vía CI/CD |

## Bucket A — Lo que genera el CLI (coste ≈ horas por módulo)

Un módulo se declara en un fichero `*.module.yaml` y `catalyst generate` emite backend y frontend
completos. Definir la entidad + generar + ajustar textos es trabajo de horas, no de días.

### Lo que expresa el esquema YAML

- **Tipos de campo**: id, varchar, text, int/smallint/bigint, decimal, float, boolean, date,
  timestamp, enum, json/jsonb, blob, char, array, `password` (hash bcrypt automático al escribir,
  oculto al leer) y `encrypted`.
- **Relaciones**: one-to-one, one-to-many, many-to-one y many-to-many con tabla pivote generada
  (la pivote admite sus propios campos, APIs y flags).
- **Índices**: simples, únicos y compuestos.
- **Flags de módulo**: multi-tenant (`hasTenant`), auditoría (bloque `auditing` con `isActive`, `excludedFields`
  y `maskedFields`), OAuth (`hasOAuth`),
  entidades con traducción por idioma (`isI18n` con tabla companion).
- **Presentación**: widget de formulario por campo (select, search-select, async-search,
  multi-select, grids maestro-detalle), agrupación en tabs/grupos, ancho de campo, ocultación
  en lista/detalle, icono y modo de detalle (página o diálogo).
- **Recorte**: operaciones o ficheros excluibles de la generación.

### Backend generado por módulo

- **API CRUD completa por partida doble**: controladores REST y resolvers GraphQL para el
  vocabulario cerrado de operaciones — count, create, createBatch, delete, find, findById, get,
  paginate, update, updateById, upsert, max/min/sum.
- Un handler + service de aplicación por operación (arquitectura hexagonal, listos para insertar
  lógica de negocio).
- **Validación automática** derivada del YAML (longitudes, nullabilidad, enums, formatos):
  se aplica antes de entrar al handler; también formatea la salida (p. ej. password nunca se expone).
- Modelo Drizzle + repositorio, fragmento de esquema GraphQL, DTOs.
- **Seeds de permisos IAM**: cada módulo registra sus permisos automáticamente y las APIs quedan
  protegidas con el decorador de autorización.
- Tests e2e de aceptación opcionales (flag del generador).

### Frontend generado por módulo

- **Pantalla de listado**: data-table con ordenación, paginación servidor, búsqueda, filtros,
  export, configuración de columnas y celdas tipadas (booleanos, relaciones resueltas).
- **Formulario de detalle** con validaciones espejo del YAML, layout en grid de 12 columnas,
  tabs/grupos, y todos los widgets declarados (selects asíncronos, grids de selección múltiple…).
- Modo maestro-detalle embebido (entidad hija gestionada dentro del formulario del padre).
- Entrada de navegación en el sidebar, breadcrumbs, resolvers de ruta que precargan opciones
  de relaciones, operaciones GraphQL tipadas y claves i18n (en/es).

### Additional APIs (semi-generado)

Para verbos que no son CRUD (p. ej. "reset password", "heredar permisos") el YAML declara método
HTTP + ruta + tipo de resolver, y el CLI genera el andamiaje (controller + resolver + handler
vacío). **La lógica interna del handler es siempre bucket C.**

### Ciclo de vida del proyecto (CLI)

| Comando | Qué hace |
| --- | --- |
| `catalyst new` | Crea el monorepo completo de una aplicación nueva |
| `catalyst generate back/front module` | Genera un módulo desde su YAML |
| `catalyst origin` | Reconcilia regeneraciones con código editado a mano (diff/accept/reject) |
| `catalyst env` | Cifra/descifra ficheros de entorno con SOPS |
| `catalyst provision` / `deploy` | Provisiona hosting/DNS/CI-CD y despliega por entorno |
| `catalyst sheets` | Sincroniza esquemas con Google Sheets (modelado con el cliente) |

La regeneración convive con el código a mano: los ficheros modificados nunca se pisan; el CLI
deja una propuesta `.origin` al lado para reconciliar. Personalizar un módulo generado no lo
"rompe" ni obliga a mantenerlo fuera del generador.

## Bucket B — Módulos de plataforma (coste ≈ configuración)

Funcionalidad ya construida, con pantallas de administración incluidas. Si el requisito encaja
en lo listado, el coste es parametrización y datos, no desarrollo.

### IAM — identidad y autorización

- Cuentas (usuario o servicio), usuarios con 2FA TOTP y flujo de recuperación de contraseña,
  roles, permisos finos por bounded context, etiquetas y tenants jerárquicos.
- RBAC de alto rendimiento: permisos denormalizados en la cuenta (autorización O(1) por request).
- Proteger una API nueva = anotar con el permiso, ya sembrado por el generador. El frontend
  se gatea con las mismas claves de permiso.
- Multi-tenancy: cuentas en varios tenants, jerarquía con descendientes, scoping en consultas.
- CRUD de administración completo para todas las entidades + bootstrap idempotente de admin inicial.

### OAuth — servidor de autorización

- Grant types: authorization_code, client_credentials, password y refresh_token.
- Modelo application/client/scope (un scope mapea a roles IAM), tokens JWT RS256 revocables e
  inmutables, TTLs configurables por cliente. UI de administración completa.

### Tools — configuración, base de datos y campos personalizados

- **key-value**: configuración runtime sin redeploy, 9 tipos incluido SECRET (cifrado asimétrico,
  nunca cacheado), activable/desactivable.
- **procedures**: funciones y triggers de Postgres versionados con detección de drift por hash.
- **migrations**: migraciones SQL declarativas con orden de ejecución y estado.
- **custom fields**: campos personalizados definibles en runtime, sin redeploy ni cambio de
  esquema. Modelo de cuatro piezas: **grupos** (secciones visuales reutilizables entre
  entidades), **definiciones** tipadas (TEXT, NUMBER, DATE, BOOLEAN, SELECT, MULTISELECT; flags
  required/searchable/filterable, escala decimal, `key` inmutable), **opciones** de catálogo
  para los selects (código inmutable) e **inventario de entidades** habilitadas. Etiquetas
  traducibles (i18n embebido) y UI de administración completa para las cuatro piezas. La captura
  de valores en una entidad de negocio se activa por entidad con el flag `hasCustomFields` del
  YAML — ver avisos.

### Dashboard — cuadros de mando

- Layouts personalizables por usuario (grid drag & drop persistido).
- Catálogo de widgets con **tres arquetipos declarativos** (stat, chart, table): un widget nuevo
  sobre datos existentes se declara con una factoría + fuente de datos GraphQL + permiso; horas,
  no días. Visibilidad gateada por permisos automáticamente.

### Reporting — motor de informes

- Modelo de dos capas: **cubo** (whitelist en código de tablas, joins, dimensiones y medidas,
  revisado y con scoping multi-tenant obligatorio) e **informe** (selección guardada sobre un cubo,
  creable desde la UI).
- Catálogo de informes con favoritos y categorías, visor con export tipo CSV/XLSX, informes de
  sistema curados, ejecución cliente (hasta 50.000 filas) o servidor paginada, pool de BD read-only dedicado.
- Coste: informe nuevo sobre cubo existente ≈ configuración; **cubo nuevo = desarrollo acotado** (bucket C).

### Hub — SSO y launcher de aplicaciones

- Registro central de aplicaciones satélite con SSO OAuth 2.0 Authorization Code (RS256/JWKS)
  y sesión compartida (saltar entre apps sin re-login).
- Alta de una app = una pantalla: provisiona automáticamente application/client/scopes OAuth y
  entrega las credenciales una única vez. Una app satélite se conecta **solo con variables de
  entorno**, sin desarrollo adicional. Incluye launchpad para el usuario final.

### Queue Manager — colas de trabajo

- Colas BullMQ/Redis con registro de jobs (estados waiting/active/completed/failed/delayed/paused,
  etiquetas filtrables).
- UI de monitorización: lista y detalle de colas, inspector de payload de jobs, polling en vivo,
  filtrado de fallidos. Los **procesadores de jobs** (la lógica que ejecuta cada job) son bucket C.

### SAP Integration — sincronización con S/4HANA

- Sync event-driven sin desarrollo ABAP: SAP notifica por CloudEvents (Event Mesh) y Aurora
  recupera el dato por OData (push-then-pull); fallback por polling disponible.
- Event log idempotente con dead-letter, estado de sincronización por entidad y almacén unificado
  de errores (distingue "SAP inaccesible" de "error de mapeo"). Tres pantallas de monitorización read-only.
- Conexión public-cloud (OAuth2) u on-premise (basic auth) por configuración.
- Piloto implementado: Business Partner con réplica local. **Cada objeto SAP adicional requiere
  su projector** (mapeo OData → réplica): desarrollo acotado, bucket C.

### Capacidades transversales

| Capacidad | Qué incluye |
| --- | --- |
| Auditoría | Registro de cambios de datos por fila, antes/después, que se confirma o se revierte con la escritura; campos excluidos y enmascarados declarados en el YAML; consulta de solo lectura, sin rollback |
| i18n | Backend y frontend en inglés y español; entidades traducibles por idioma vía YAML |
| Storage | Ficheros/adjuntos sobre Azure Blob con URLs firmadas (SAS) |
| Mailer | Envío SMTP (usado p. ej. en recuperación de contraseña) |
| Theming | Paletas y branding configurables en frontend |
| Query DSL | Todas las APIs de listado aceptan un contrato común de filtrado/orden/paginación/agregación, mismo en back y front |

## Bucket C — Lo que siempre es custom (el esfuerzo real del proyecto)

- Lógica de negocio: reglas dentro de handlers, cálculos, workflows, máquinas de estado.
- Lógica de los additional APIs y de los procesadores de jobs.
- Pantallas fuera del patrón listado + detalle (wizards, editores visuales, portales públicos).
- Integraciones con sistemas que no sean SAP S/4 (o mecanismos distintos al event-driven descrito).
- Projectors de nuevos objetos SAP; cubos nuevos de reporting; widgets no cubiertos por los tres arquetipos.
- Webhooks salientes (ver avisos), notificaciones push, tiempo real.
- Migración de datos desde sistemas legados.

## Calibración de esfuerzo

Valores del equipo (julio 2026). Las horas asumen desarrollo con Claude Code sobre la plataforma
e incluyen implementación, ajuste fino y revisión de la pieza. La gestión de proyecto, reuniones
y margen comercial NO van dentro: se aplican como coeficiente global sobre el total.

### Escala principal: módulos CRUD

Clasifica cada entidad/pantalla del PRD en un nivel. El número de campos fija el punto de
partida (T1–T3); las relaciones con proceso, la personalización de pantallas y salirse del
código generado escalan a T4–T6. Ante la duda entre dos niveles, toma el superior.

| Nivel | Criterios | Esfuerzo |
| --- | --- | --- |
| **T1 — CRUD simple** | 2–5 campos, sin relaciones relevantes, pantallas generadas tal cual | 4 h |
| **T2 — CRUD medio** | 6–10 campos | 8 h |
| **T3 — CRUD complejo** | 10–20 campos | 16 h |
| **T4 — CRUD con relaciones y pantallas personalizadas** | ≥15 campos, relaciones many-to-many con procesos complejos, personalización de las pantallas generadas | 24 h |
| **T5 — CRUD con procesos complejos fuera del codegen** | Relaciones + pantallas personalizadas + flujos/rutas fuera del patrón generado de Aurora | 40 h |
| **T6 — Pantalla extremadamente compleja** | Editores, wizards o pantallas a medida de alta complejidad | 56 h |

### Piezas no CRUD

Derivadas por complejidad relativa de la escala anterior (columna "Base") — validar con datos
reales cuando existan.

| Pieza | Esfuerzo | Base |
| --- | --- | --- |
| Widget de dashboard declarativo (stat/chart/table) | 4 h | ≈ T1 |
| Informe sobre cubo existente | 2 h | configuración |
| Cubo de reporting nuevo + informe de sistema | 16 h | ≈ T3 |
| Additional API (andamiaje + lógica media) | 8 h | ≈ T2 |
| Regla de negocio en handler (validación cruzada, cálculo) | 4 h | ≈ T1 |
| Cola nueva + procesador de jobs | 16 h | ≈ T3 |
| Objeto SAP nuevo (projector + réplica + monitorización) | 24 h | ≈ T4 |
| App satélite conectada al Hub (SSO) | 2 h | configuración |
| Setup de proyecto nuevo (new + provision + deploy + IAM base) | 16 h | ≈ T3 |

## Avisos para no estimar mal

- **Webhooks**: el módulo está declarado en el esquema pero **no implementado**; cualquier
  requisito de webhooks salientes es desarrollo nuevo (bucket C), no configuración.
- **Custom fields**: la captura de valores extremo a extremo está activa. El flag
  `hasCustomFields: true` en el YAML de un módulo genera el path de escritura completo (creación y
  edición del padre y sus valores en una transacción, validación fail-closed contra la definición,
  filtrado por valor en el listado) y el formulario, la lista y el filtro correspondientes en el
  frontend — capa de configuración + regeneración, no desarrollo a medida. Un aviso sobre su
  semántica: un campo requerido nuevo, asociado a la entidad después de crear registros, bloquea la
  edición de esos registros hasta que alguien rellena el valor — a tener en cuenta al planificar
  cuándo se introduce un campo requerido. Detalle: `backend/.claude/skills/catalyst-tools/SKILL.md`.
- **Idiomas**: hoy se distribuyen inglés y español; añadir un idioma es trabajo de traducción +
  alta, no de arquitectura.
- **OIDC Discovery**: el SSO del Hub usa configuración explícita por variables de entorno; no hay
  `.well-known/openid-configuration`. Integrar terceros que lo exijan es bucket C.
- **Reporting en modo cliente**: tope de 50.000 filas por diseño; volúmenes mayores usan modo
  servidor paginado o export.
- **La UI de administración generada es de back-office**: funcional y consistente, pero si el
  cliente espera una experiencia de producto a medida (público final, branding fuerte), esas
  pantallas son bucket C.
- **El generador no estima la migración de datos**: cargar datos existentes del cliente es
  siempre una partida propia.
