#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC="${ROOT}/udemy-gemini-bridge"
OUT="${ROOT}/udemy-gemini-bridge-release"

if [[ ! -f "${SRC}/manifest.json" ]]; then
  echo "missing ${SRC}/manifest.json" >&2
  exit 1
fi

rm -rf "${OUT}"
mkdir -p "${OUT}"
cp "${SRC}/manifest.json" "${SRC}/background.js" "${SRC}/udemy_script.js" "${SRC}/gemini_script.js" "${SRC}/styles.css" "${OUT}/"

python3 -m json.tool "${OUT}/manifest.json" >/dev/null
echo "OK: load unpacked extension from:"
echo "  ${OUT}"
