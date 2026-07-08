#!/usr/bin/env bash
#
# worktree-link.sh — prepara un git worktree para que arranque como el repo principal.
#
# Por qué existe:
#   backend/frontend consumen aurora-core-back/front con `link:../../aurora-core-*`.
#   core-back declara @nestjs/* como peerDependencies y, al ser un directorio físico
#   compartido, ancla ese peer al store .pnpm de UN solo consumidor (el repo principal).
#   Si el worktree hace su propio `pnpm install`, su store diverge del de core-back y
#   NestJS ve dos clases ConfigService distintas -> falla la inyección de dependencias.
#
# Qué hace (idempotente):
#   1. Comparte el node_modules del repo principal (unifica el store -> resuelve el singleton).
#   2. Enlaza artefactos locales gitignored que el worktree no hereda (.keys, .env).
#   3. Desactiva el "deps-check" de pnpm SOLO en este worktree (pnpm 11 lo lee de
#      pnpm-workspace.yaml en camelCase) y oculta el cambio a git con --skip-worktree,
#      para que `pnpm dev` no lo confunda con node_modules desincronizado.
#
# Requisito: las dependencias del worktree deben coincidir con las del main (misma rama de deps).
#
set -euo pipefail

W="$(git rev-parse --show-toplevel)"
MAIN="$(cd "$(git rev-parse --git-common-dir)/.." && pwd -P)"

if [ "$W" = "$MAIN" ]; then
  echo "[worktree-link] En el repo principal ($MAIN); nada que enlazar."
  exit 0
fi

echo "[worktree-link] worktree: $W"
echo "[worktree-link] main:     $MAIN"

# --- Guardia: lockfile == main (fuente de verdad de lo instalado; los scripts no cuentan) ---
if ! diff -q "$MAIN/pnpm-lock.yaml" "$W/pnpm-lock.yaml" >/dev/null 2>&1; then
  echo "[worktree-link] ❌ pnpm-lock.yaml del worktree difiere del main."
  echo "                Las dependencias no coinciden; compartir node_modules re-anclaría"
  echo "                core-back y rompería el main. Alinea las deps con el main, o haz un"
  echo "                'pnpm install' propio a sabiendas."
  exit 1
fi

# --- 1. Compartir node_modules del main ---
for d in node_modules backend/node_modules frontend/node_modules; do
  rm -rf "$W/$d"                 # sobre un symlink borra el enlace, no el destino
  ln -sfn "$MAIN/$d" "$W/$d"
done
echo "[worktree-link] node_modules ×3 -> main."

# --- 2. Artefactos locales gitignored ---
ln -sfn "$MAIN/backend/.keys" "$W/backend/.keys"
if [ ! -e "$W/backend/.env" ] && [ -e "$MAIN/backend/.env" ]; then
  ln -sfn "$MAIN/backend/.env" "$W/backend/.env"
fi
echo "[worktree-link] backend/.keys -> main (.env: $([ -e "$W/backend/.env" ] && echo ok || echo ausente))."

# --- 3. Desactivar el deps-check de pnpm SOLO en este worktree ---
WS="$W/pnpm-workspace.yaml"
if ! grep -q '^verifyDepsBeforeRun:' "$WS"; then
  printf '\n# worktree-local: node_modules es symlink al main; pnpm lo vería como desincronizado.\nverifyDepsBeforeRun: false\n' >> "$WS"
  echo "[worktree-link] verifyDepsBeforeRun: false añadido a pnpm-workspace.yaml (worktree)."
fi
git -C "$W" update-index --skip-worktree pnpm-workspace.yaml
echo "[worktree-link] pnpm-workspace.yaml marcado --skip-worktree (git ignora el cambio local)."

echo "[worktree-link] ✅ listo. Arranca con: pnpm dev:wt"
