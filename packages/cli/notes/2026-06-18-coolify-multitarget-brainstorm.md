# Brainstorm — Deploy multi-target (Coolify, Plesk y otros)

> Estado: **entrega 1 implementada** (`openspec/changes/add-coolify-server-provisioning/`, archivada);
> **entrega 2 especificada e implementada** en `openspec/changes/archive/2026-10-17-add-coolify-app-deployment/` (API de
> Coolify activada, capa de aplicación, cuenta de despliegue, conjunto `github/coolify` de
> `catalyst pipeline`); la entrega 3 (copias de seguridad) está pendiente. Esta nota es la
> exploración original.
> Fecha de la sesión: 2026-06-18 / 2026-06-19.
> Proyecto afectado: `aurora-catalyst-cli`.
> Este documento es autocontenido: una sesión futura (u otra persona) puede retomar en frío leyendo solo esto.

---

## 1. Objetivo

Poder crear una app con Aurora Catalyst y, **con un solo comando**, desplegarla y que quede
accesible desde internet. La iniciativa estaba parada (pensada contra **Plesk**); se quiere
**pivotar a Coolify** como plataforma para simplificar, **manteniendo Plesk como alternativa**
e **incluyendo más proveedores después** (Azure, GCP, …).

Rutina mental del usuario:

- **SI NO HAY COOLIFY** → instalar Coolify → configurarlo y securizarlo.
- **SI HAY COOLIFY** → configurar cliente (si procede) → configurar aplicación (si procede) →
  configurar N entornos según el `aurora.yaml` (bases de datos, node, nginx, etc.) →
  generar pipelines en GitHub Actions → lanzar pipelines.

Se da acceso **root** de un servidor Ubuntu y una rutina se encarga de todo.

---

## 2. Estado real del comando hoy (NO es un scaffold a medias)

Arquitectura hexagonal limpia (puertos + adaptadores) en `src/deploy/`. Tres comandos oclif:

- **`catalyst deploy`** → `git push origin <source>:environments/<env>`. Dispara el pipeline.
  Funciona y tiene tests. (`src/commands/deploy/index.ts`, `src/deploy/domain/trigger.ts`)
- **`catalyst provision`** → aprovisiona el servidor **Plesk** de verdad:
  - DNS vía **IONOS REST** (`api.hosting.ionos.com/dns/v1`, header `X-API-Key`).
  - Hosting vía **Plesk REST** (`:8443/api/v2`, `X-API-Key`) + **Plesk XML API**
    (`/enterprise/control/agent.php`, header `KEY`) + **SSH** (`execSync('ssh …')`) para shell,
    Let's Encrypt, nginx, etc.
  - CI/CD: `gh secret set` / `gh variable set` (shell-out al CLI `gh`).
  - (`src/commands/provision/index.ts`, `src/deploy/services/deploy.service.ts`,
    `src/deploy/adapters/{plesk-hosting,ionos-dns,github-cicd,ssh-keygen}.adapter.ts`)
- **`catalyst pipeline`** → genera el workflow de GitHub Actions desde plantilla. Solo existe
  `src/templates/pipeline/github/plesk/deploy.yml`. Interactivo (`@inquirer/select`).

Puertos: `src/deploy/ports/{hosting,dns,cicd,ssh,logger}.port.ts`.
Wiring: `src/deploy/factories/adapter.factory.ts`.
Config loader: `src/deploy/domain/config.ts` (lee `aurora.yaml`).
Tests: `test/deploy/` (config, plan-builder, plan-resolver, sops, trigger). Sin tests de adaptadores.

Deps relevantes: `@oclif/core`, `@inquirer/select`, `ora`, `chalk`, `yaml`, `dotenv`.
**Sin** ssh2/node-ssh/dockerode/SDK Plesk/@octokit: Plesk vía `fetch()` nativo, SSH/gh/ssh-keygen/sops vía shell-out.

**No hay ninguna referencia a Coolify, Docker, systemd ni docker-compose en el repo.**

---

## 3. Decisiones cerradas (con su porqué)

### D1 — GitHub Actions se queda (no vamos a "Coolify nativo puro")
Razón **operativa**: visibilidad para el desarrollador. Con acceso a GitHub ve correr los
despliegues y puede relanzarlos; es el mismo flujo que con cualquier otra plataforma.
→ Modelo: **GH Actions corre el pipeline (tests incluidos) y al final dispara el deploy en
Coolify**. (Entrega 2: el disparo es una llamada SSH a un comando forzado de una cuenta
dedicada, no un deploy-hook; ver `add-coolify-app-deployment`, decisión 11.) No se pierde el gate de tests ni la visibilidad. Coolify pasa a
ser el "publicador".

### D2 — Multi-target es el principio rector
El puerto `hosting.port.ts` ya separa "qué" de "contra qué plataforma". Coolify **no reemplaza**
Plesk: es **otro adaptador** detrás del mismo puerto, con la puerta abierta a
`azure-hosting.adapter`, `gcp-hosting.adapter`.
→ No diseñamos "el flujo Coolify": diseñamos "el flujo de provisioning" y Coolify es la primera
implementación nueva.

### D3 — Build pack: Dockerfile generado por el CLI, dos apps Coolify por entorno
> Superado en la entrega 2: Coolify no construye. Los Dockerfiles son archivos planos del conjunto
> `github/coolify` (`catalyst pipeline`), GitHub Actions construye y publica las imágenes en GHCR, y
> Coolify solo ejecuta dos aplicaciones de imagen Docker por entorno. La idea de «aplicación
> Dockerfile con base directory» no se implementa (`add-coolify-app-deployment`, decisiones 3 y 8).

Coolify soporta Nixpacks / Dockerfile / Compose y tiene *base directory* por aplicación
(un repo respalda varias apps apuntando a `backend/` y `frontend/`).
- **Nixpacks descartado**: su autodetección adivina, y en un monorepo pnpm con dos apps es
  donde más se rompe.
- **Dockerfile elegido**: determinista, revisable en PR, **idéntico el día de Azure/GCP**
  (un contenedor es un contenedor). En framework mode, el CLI lo **genera** (plantilla `.eta`).
- La **DB** queda como **recurso gestionado por Coolify**, fuera del Dockerfile (no Compose).

### D4 — El proveedor es propiedad del PROYECTO, no del entorno (modelo "B")
Los entornos son un eje de **fidelidad a producción** (staging ≈ prod con menos potencia), no de
plataforma. No tiene sentido staging en Plesk/IONOS y prod en Azure/Coolify: validarías contra
una infra que no es la real. Mismo proveedor, misma infra, distinta talla.
→ Además limpia la hexagonal: el adaptador se resuelve **una sola vez por ejecución** (se inyecta
al arrancar), no con un `if target === …` dentro del bucle de entornos.
→ `aurora.yaml`: `deployment.provider` a nivel proyecto + config específica de esa plataforma a
su lado; `environments:` con forma común (dominio, dns, db) + *sizing* por entorno.

---

## 4. El insight central: el puerto actual es una abstracción con fugas

`hosting.port.ts` **está modelado con la forma de Plesk**: `createSubscription`,
`enableShellAccess`, `disableProxyMode`, `installSslCertificate`, `setNginxDirectives`,
`enableNodeJs`, `installSshKey`. Eso no son conceptos universales de hosting — son conceptos de
Plesk. Coolify no tiene "subscriptions" ni "proxy mode" y el SSL es automático.

**El trabajo de fondo de la iniciativa es re-expresar el puerto al nivel de la intención**, no de
la mecánica:

| Intención (puerto)        | Plesk lo hace…                  | Coolify lo hace…                          |
| ------------------------- | ------------------------------- | ----------------------------------------- |
| `ensurePlatform()`        | (asume Plesk ya instalado)      | detecta → instala → securiza Coolify      |
| `ensureApplication()`     | crea subscription + vhost       | crea project → application (Dockerfile)   |
| `ensureDatabase()`        | REST `/databases`               | crea recurso DB gestionado                |
| `ensureRouting()`         | nginx + Let's Encrypt por SSH   | Traefik + SSL automático                  |
| `registerDeployTrigger()` | secrets SSH/FTP en GitHub       | deploy-hook + token en GitHub secrets     |

Lo común (qué pasos, en qué orden, el reporte) vive en el servicio; lo específico, en el adaptador.
`ensurePlatform()` es responsabilidad **nueva** (Plesk se asumía pre-existente) y es justo el
"SI NO HAY COOLIFY → instalar+securizar".

---

## 5. Hechos de Coolify verificados (investigación 2026-06)

### Build packs / monorepo
Soporta Nixpacks, Dockerfile, Docker Compose, static. Tiene *base directory* por app; un repo
puede respaldar varias apps. (Detalle de endpoints exactos: pendiente de cerrar en diseño.)

### API + deploy automation
- API REST con **token Bearer**.
- **Deploy-hook por recurso**: URL que, al recibir un `curl -X POST` con `Authorization: Bearer`,
  dispara build+deploy de esa aplicación. Encaja con el adaptador `github-cicd` actual
  (`gh secret set`): el token y el hook se guardan como **secrets de GitHub**.
- (Forma exacta de endpoints de creación de project/app/db: **verificar contra doc en diseño**.)

### Recursos gestionados
DB (Postgres/MySQL) como recurso gestionado; reverse-proxy **Traefik** (Caddy opcional); **SSL
Let's Encrypt automático por dominio**; modelo projects → environments → resources.

### Instalación (verificado a nivel de install.sh + docker-compose.prod.yml)
- Install oficial `curl … | bash` es **idempotente** y es **también el mecanismo de upgrade**.
  En re-ejecución: respeta lo existente, hace merge del `.env` (valores actuales ganan), no
  reescribe SSH key si existe el volumen `coolify-db`.
- **Detección "ya instalado"**: `docker volume ls | grep coolify-db` (señal que usa el propio
  script). Fichero testigo: `/data/coolify/source/.env`. Contenedores: `coolify`, `coolify-db`,
  `coolify-redis`, `coolify-realtime` (+ `coolify-proxy` tras primer deploy).
- **No hay servicio systemd** — todo son contenedores Docker con `restart: always`.
- **Puertos**: 22, 80, 443 (Traefik), 8000 (dashboard; app escucha 8080 dentro del contenedor),
  6001/6002 (realtime/terminal; 6002 hardcoded). Postgres(5432)/Redis(6379) internos, no publicados.
- **Gotcha**: ejecutar el install concurrente puede corromper `APP_KEY` ("The MAC is invalid").
  Respaldar `/data/coolify/source/.env` antes; nunca concurrente.

### Seguridad (verificado — preocupación principal del usuario)
- **CRÍTICO: Docker se salta UFW.** Docker escribe sus propias reglas NAT en iptables, así que
  `ufw deny 8000` **NO** bloquea el dashboard. El install script **no toca el firewall** (es
  trabajo del operador). Para cerrar puertos de verdad: firewall del proveedor cloud (Hetzner,
  AWS SG…) o `chaifeng/ufw-docker` (cadena `DOCKER-USER`).
- Dashboard (8000): tras **dominio propio + SSL**, activar **2FA**, **cerrar el registro público**
  tras crear el primer admin.
- **Token de API**: scope mínimo, como secret, nunca en logs de build.
- **Modelo SSH**: tras instalar, Coolify gobierna el servidor con **su propia clave SSH**; el root
  que se da es solo para el install inicial. Endurecer SSH después (solo clave, sin password).
- **Socket de Docker**: Coolify lo necesita = poder root de facto. El host tiene que estar
  bloqueado a nivel de red.
- Conflictos conocidos: incompatible con Plesk/cPanel en la misma máquina; 8000 choca con
  Portainer/Plausible; carrera UFW/Docker en Hetzner puede causar lockout de SSH.

---

## 6. Alcance propuesto para el incremento 1 (recomendación, sin cerrar)

1. **Generalizar el puerto** de hosting al nivel de intención (tabla §4) — sin romper Plesk.
2. **Adaptador Coolify end-to-end**: detectar/instalar/securizar + crear project/app/db +
   registrar deploy-hook.
3. **Plantilla de pipeline Coolify** para `catalyst pipeline` (GH Actions → deploy-hook).
4. **`aurora.yaml`**: nuevo bloque `deployment.provider` + sección `coolify`.
5. **Reutilizar** los comandos actuales (`provision`/`deploy`/`pipeline`): el provider elige el
   adaptador; no hacen falta comandos nuevos.
6. **Azure/GCP**: diseñar las costuras para que entren después, **sin implementarlos** (YAGNI).

---

## 7. Preguntas (respondidas)

- **P1 — Granularidad del incremento 1**: respondida. Tres entregas: (1) la capa de servidor
  (endurecimiento, cortafuegos, Docker, Coolify a una versión fijada, `provision audit`), (2) el
  arranque de la API de Coolify y la capa de aplicación, (3) copias de seguridad.
- **P2 — Securización: opinada vs asistida**: respondida. El CLI aplica el endurecimiento (SSH solo
  con clave, `fail2ban`, conjunto exacto de reglas del cortafuegos, actualizaciones de seguridad
  desatendidas, registro cerrado, actualización automática de Coolify desactivada) y
  `provision audit` informa de las diferencias sin cambiar el servidor.

Las dos están decididas y especificadas en `openspec/changes/add-coolify-server-provisioning/`.

---

## 8. A verificar cuando se escriba el diseño/propuesta

- Endpoints exactos de la API de Coolify para crear project / application / database / env vars
  y para obtener el deploy-hook (forma + auth).
- Cómo Coolify modela "base directory" por app y si dos apps del mismo repo comparten proyecto.
- Forma exacta del bloque `coolify:` en `aurora.yaml` (campos mínimos).
- Refactor del puerto sin romper los tests existentes de Plesk (`test/deploy/`).

---

## 9. Próximo paso

La entrega 1 sigue `openspec/changes/add-coolify-server-provisioning/` y la entrega 2 (arranque de la
API y capa de aplicación) `openspec/changes/archive/2026-10-17-add-coolify-app-deployment/`. La entrega 3 (copias de
seguridad) es un cambio OpenSpec separado.
