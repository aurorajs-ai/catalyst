#!/usr/bin/env bash
# Creates the Ansible virtualenv at <venv> from this bundle's pinned requirements.
# Idempotent: the .complete marker is written last, so an interrupted run is
# rebuilt from scratch (a venv cannot be moved, its scripts hold absolute paths).
#
# Usage: bootstrap.sh <venv>   (runs as root)
set -euo pipefail

venv=$1
bundle=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)

if [ -f "$venv/.complete" ]; then
  exit 0
fi

# python3-venv is missing from stock Ubuntu cloud images. ansible-galaxy clones the collection with git.
if ! dpkg -s python3-venv git > /dev/null 2>&1; then
  apt-get update -qq
  DEBIAN_FRONTEND=noninteractive apt-get install -y -qq python3-venv git
fi

rm -rf "$venv"
python3 -m venv "$venv"
"$venv/bin/pip" install --quiet --requirement "$bundle/requirements.txt"
"$venv/bin/ansible-galaxy" collection install --requirements-file "$bundle/requirements.yml" --collections-path "$venv/collections"
touch "$venv/.complete"
