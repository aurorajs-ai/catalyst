#!/usr/bin/env bash
#
# worktree-link.sh — prepara un git worktree para que arranque como el repo principal.
#
# Por qué existe:
#   Un worktree no hereda los ficheros gitignored, y el backend no arranca sin ellos:
#   las claves OAuth de desarrollo y de cada entorno (backend/.keys) y el backend/.env
#   descifrado. Este script los enlaza al checkout principal, que es donde viven.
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

# --- Artefactos locales gitignored ---
if [ -e "$MAIN/backend/.keys" ]; then
  ln -sfn "$MAIN/backend/.keys" "$W/backend/.keys"
  echo "[worktree-link] backend/.keys -> main."
else
  echo "[worktree-link] ⚠️  $MAIN/backend/.keys no existe; el backend no arrancará sin claves OAuth."
fi

if [ ! -e "$W/backend/.env" ] && [ -e "$MAIN/backend/.env" ]; then
  ln -sfn "$MAIN/backend/.env" "$W/backend/.env"
fi
echo "[worktree-link] backend/.env: $([ -e "$W/backend/.env" ] && echo ok || echo ausente)."

echo "[worktree-link] ✅ listo. Ahora: pnpm install && pnpm dev"
