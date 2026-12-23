#!/usr/bin/env bash
# Vérifications du projet, lancées par l'étape verify du harnais.
set -euo pipefail
cd "$(dirname "$0")/.."
npm test
node scripts/check.mjs
