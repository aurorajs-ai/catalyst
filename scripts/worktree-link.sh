#!/usr/bin/env bash
#
# worktree-link.sh — prepara un git worktree para que arranque como el repo principal.
#
# Por qué existe:
#   Un worktree no hereda los ficheros gitignored, y el backend no arranca sin ellos:
#   las claves OAuth (backend/.keys) y el backend/.env descifrado. Este script los enlaza
#   al checkout principal, que es donde viven.
#
# Qué NO hace ya (y por qué):
#   Hasta la consolidación de core-back en packages/core-back, este script compartía el
#   node_modules del main. La razón era que backend/frontend consumían core-back con
#   `link:../../aurora-core-*`, un directorio FÍSICO externo: si el worktree hacía su propio
#   `pnpm install`, su store divergía del de core-back, NestJS veía dos clases ConfigService
#   distintas y fallaba la inyección de dependencias.
#
#   Eso ya no puede pasar. core-back es un paquete del workspace, así que un `pnpm install`
#   propio del worktree instala TAMBIÉN su copia del paquete: el árbol es coherente consigo
#   mismo, sin depender de ningún directorio externo. Cada worktree instala lo suyo.
#
#   Con ello desaparecen también el `verifyDepsBeforeRun: false` y el `--skip-worktree` sobre
#   pnpm-workspace.yaml, que solo existían para que pnpm no viera como desincronizado un
#   node_modules que era un symlink al main.
#
# Limpieza de estado heredado (idempotente):
#   Un worktree creado ANTES de este cambio arrastra tres artefactos del script viejo:
#   los node_modules como symlinks al main, el bloque añadido al final de pnpm-workspace.yaml
#   (línea en blanco + comentario `# worktree-local:` + `verifyDepsBeforeRun: false`), y el
#   `--skip-worktree` sobre ese fichero. Los tres son TRAMPAS con el
#   flujo nuevo: si se ejecuta `pnpm install` con el node_modules aún enlazado, la instalación
#   escribe A TRAVÉS del symlink sobre el node_modules del checkout principal — exactamente la
#   corrupción que el script viejo existía para evitar. Por eso este script los deshace ANTES de
#   devolver el control, y lo anuncia.
#
# Uso:
#   bash scripts/worktree-link.sh    # desde la raíz del worktree
#   pnpm install                     # el worktree instala lo suyo
#   pnpm dev
#
set -euo pipefail

W="$(git rev-parse --show-toplevel)"
MAIN="$(cd "$(git rev-parse --git-common-dir)/.." && pwd -P)"

# -ef compara dispositivo+inodo, no cadenas: `--show-toplevel` devuelve la ruta tal y como la
# escribió el usuario y `--git-common-dir`+`pwd -P` la normaliza, así que en un sistema de ficheros
# insensible a mayúsculas (/Users/carlos/Projects vs /Users/carlos/projects) la comparación textual
# falla y el script se cree en un worktree estando en el principal — enlazando .keys sobre sí mismo.
if [ "$W" -ef "$MAIN" ]; then
  echo "[worktree-link] En el repo principal ($MAIN); nada que enlazar."
  exit 0
fi

echo "[worktree-link] worktree: $W"
echo "[worktree-link] main:     $MAIN"

# --- Estado heredado del script antiguo (idempotente) -------------------------
# Solo se toca lo que sea DEMOSTRABLEMENTE un artefacto del script viejo: un node_modules que es
# un symlink. Un directorio real es una instalación legítima del worktree y NO se borra nunca.
CLEANED=0

for REL in "node_modules" "backend/node_modules" "frontend/node_modules"; do
  TARGET="$W/$REL"
  if [ -L "$TARGET" ]; then
    rm -f "$TARGET"
    echo "[worktree-link] 🧹 $REL era un symlink al main; eliminado (un 'pnpm install' habría escrito a través de él)."
    CLEANED=1
  fi
done

WS="$W/pnpm-workspace.yaml"

# El `--skip-worktree` se limpia ANTES de editar el fichero, para que git vea la edición.
if [ -e "$WS" ] && git ls-files -v -- "$WS" | grep -q '^S'; then
  git update-index --no-skip-worktree -- "$WS"
  echo "[worktree-link] 🧹 pnpm-workspace.yaml: --skip-worktree eliminado."
  CLEANED=1
fi

# El script viejo añadía TRES líneas al final del fichero: una línea en blanco, el comentario
# `# worktree-local: ...` y el flag. Se quitan las tres. Quitar solo el flag dejaba un comentario
# huérfano y una línea en blanco en un fichero TRACKED, mientras el script anunciaba que había
# limpiado el estado heredado: el fichero seguía apareciendo modificado en `git status`.
if [ -e "$WS" ] && grep -qE '^[[:space:]]*(verifyDepsBeforeRun:[[:space:]]*false[[:space:]]*|# worktree-local:.*)$' "$WS"; then
  grep -vE '^[[:space:]]*(verifyDepsBeforeRun:[[:space:]]*false[[:space:]]*|# worktree-local:.*)$' "$WS" \
    | awk 'NF { last = NR } { line[NR] = $0 } END { for (i = 1; i <= last; i++) print line[i] }' \
    > "$WS.tmp"
  mv "$WS.tmp" "$WS"
  echo "[worktree-link] 🧹 pnpm-workspace.yaml: bloque heredado eliminado ('verifyDepsBeforeRun: false', su comentario y la línea en blanco)."
  CLEANED=1
fi

if [ "$CLEANED" -eq 1 ]; then
  echo "[worktree-link] Estado heredado del script antiguo limpiado; este worktree ya usa el flujo nuevo."
fi

# --- Artefactos locales gitignored ---
if [ -e "$MAIN/backend/.keys" ]; then
  ln -sfn "$MAIN/backend/.keys" "$W/backend/.keys"
  echo "[worktree-link] backend/.keys -> main."
else
  echo "[worktree-link] ⚠️  $MAIN/backend/.keys no existe; el backend no arrancará sin claves OAuth."
fi

# Las claves que `catalyst provision` sube a Coolify, un par por entorno
# (oauth-{private,public}.<env>.key). Sin ellas en el worktree, provision no puede reutilizar el
# par del entorno y se niega a generar uno nuevo (invalidaría los secretos ya cifrados).
# Opcionales: un proyecto sin despliegue no las tiene, y entonces el patrón queda literal y -e lo descarta.
for SRC in "$MAIN"/backend/oauth-private.*.key "$MAIN"/backend/oauth-public.*.key; do
  KEY="$(basename "$SRC")"
  # Lo que ya exista en el worktree (fichero real o symlink) no se toca.
  if [ -e "$SRC" ] && [ ! -e "$W/backend/$KEY" ] && [ ! -L "$W/backend/$KEY" ]; then
    ln -sfn "$SRC" "$W/backend/$KEY"
    echo "[worktree-link] backend/$KEY -> main."
  fi
done

if [ ! -e "$W/backend/.env" ] && [ -e "$MAIN/backend/.env" ]; then
  ln -sfn "$MAIN/backend/.env" "$W/backend/.env"
fi
echo "[worktree-link] backend/.env: $([ -e "$W/backend/.env" ] && echo ok || echo ausente)."

echo "[worktree-link] ✅ listo. Ahora: pnpm install && pnpm dev"
