#!/usr/bin/env bash
# verify.sh — compila el kernel Java 21 y ejecuta ProfileApiTest.
#   bash labs/zion-java/verify.sh           # javac + tests (smoke HTTP)
#   bash labs/zion-java/verify.sh --serve   # además sirve en :8787 al terminar? no: sirve tras los tests
# Localiza un javac >= 21 en: $JAVA_HOME, PATH, ~/.jdk/*, /tmp/jdk*,
# /usr/lib/jvm/*21*, /opt/*21* — en CI, actions/setup-java con Temurin 21.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
OUT_DIR="$SCRIPT_DIR/out"

find_javac21() {
  local candidates=()
  [ -n "${JAVA_HOME:-}" ] && candidates+=("$JAVA_HOME/bin/javac")
  candidates+=( "$(command -v javac || true)" )
  candidates+=( ~/.jdk/*/bin/javac /tmp/jdk*/bin/javac /tmp/*21*/bin/javac )
  candidates+=( /usr/lib/jvm/*21*/bin/javac /usr/lib/jvm/java-*[!0-9]*/bin/javac /opt/*21*/bin/javac )
  local c version major
  for c in "${candidates[@]}"; do
    [ -n "$c" ] && [ -x "$c" ] || continue
    version="$("$c" -version 2>&1 | awk '{print $NF}')" || continue
    major="${version%%.*}"
    if [ "${major:-0}" -ge 21 ] 2>/dev/null; then
      echo "$c"
      return 0
    fi
  done
  return 1
}

JAVAC="$(find_javac21 || true)"
if [ -z "$JAVAC" ]; then
  echo "ERROR: no se encontró javac >= 21. Instala Temurin 21 o define JAVA_HOME." >&2
  echo "  Ubuntu/Debian: sudo apt install openjdk-21-jdk" >&2
  exit 1
fi
JAVA_BIN="$(dirname "$JAVAC")/java"

echo "javac: $JAVAC ($("$JAVAC" -version 2>&1))"
mkdir -p "$OUT_DIR"
# shellcheck disable=SC2086
"$JAVAC" -d "$OUT_DIR" "$SCRIPT_DIR"/*.java
"$JAVA_BIN" -cp "$OUT_DIR" ProfileApiTest "$REPO_ROOT"

if [ "${1:-}" = "--serve" ]; then
  PORT="${2:-8787}"
  echo "Sirviendo en http://localhost:$PORT/constelacion (Ctrl+C para parar)"
  exec "$JAVA_BIN" -cp "$OUT_DIR" ProfileApi --repo "$REPO_ROOT" --port "$PORT"
fi
