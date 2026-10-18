#!/usr/bin/env bash
# Runs ansible-playbook with the secrets read from standard input.
#
# Usage: run-playbook.sh <venv> <ansible-playbook arguments...>
# Standard input, line 1: a JSON object {"ENV_NAME": "value", ...}. Each entry
# becomes an environment variable of the playbook run, where tasks read it with
# lookup('env', ...) under no_log. Nothing is written to disk: the secrets live
# in pipes and in this process's environment only.
set -euo pipefail

venv=$1
shift
bundle=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)

IFS= read -r secrets_json

# A plain assignment, so a failure (bad JSON, bad name) aborts under set -e.
exports=$(
  printf '%s' "$secrets_json" | "$venv/bin/python" -c '
import json, re, shlex, sys
for name, value in json.load(sys.stdin).items():
    if not re.fullmatch(r"[A-Z][A-Z0-9_]*", name):
        sys.exit("invalid secret name: " + name)
    print("export " + name + "=" + shlex.quote(value))
'
)
eval "$exports"

# The collection lands in the venv only when installed with -p, see bootstrap.sh.
export ANSIBLE_CONFIG="$bundle/ansible.cfg"
export ANSIBLE_COLLECTIONS_PATH="$venv/collections"

exec "$venv/bin/ansible-playbook" "$@"
