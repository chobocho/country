#!/usr/bin/env bash
# build.sh — compiles the TypeScript sources and packs everything (scripts, styles, sounds)
# into one self-contained file: release/index.html. Works offline (closed network):
# needs only Node.js. The TypeScript compiler comes from, in order:
#   1) node_modules/.bin/tsc, 2) the vendored tools/vendor/typescript-6.0.3.tgz (hash-checked),
#   3) a global tsc.
# Usage: ./build.sh          build release/index.html
#        ./build.sh --test   also run tests/run.cjs
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

RUN_TESTS=0
for arg in "$@"; do
  case "$arg" in
    --test) RUN_TESTS=1 ;;
    *) echo "unknown option: $arg (available: --test)" >&2; exit 1 ;;
  esac
done

TS_TGZ=tools/vendor/typescript-6.0.3.tgz
TS_SHA256=33cd0ee1beaa8c9e9d15a9da836c62ddea4c34a42d7c2d349dbc80d94165d22a
TS_DIR=tools/.cache/typescript-6.0.3

if [ -x node_modules/.bin/tsc ]; then
  TSC=(node_modules/.bin/tsc)
elif [ -f "$TS_TGZ" ]; then
  if [ ! -f "$TS_DIR/package/bin/tsc" ]; then
    actual=$(node -e "const c=require('crypto'),f=require('fs');process.stdout.write(c.createHash('sha256').update(f.readFileSync(process.argv[1])).digest('hex'))" "$TS_TGZ")
    if [ "$actual" != "$TS_SHA256" ]; then echo "SHA-256 mismatch: $TS_TGZ" >&2; exit 1; fi
    mkdir -p "$TS_DIR"
    tar -xzf "$TS_TGZ" -C "$TS_DIR"
  fi
  TSC=(node "$TS_DIR/package/bin/tsc")
elif command -v tsc >/dev/null 2>&1; then
  TSC=(tsc)
else
  echo "TypeScript compiler not found" >&2; exit 1
fi

echo "=== 1/3  TypeScript compile ==="
rm -rf build
"${TSC[@]}" -p tsconfig.json
echo "      done: build/"

if [ "$RUN_TESTS" = 1 ]; then
  echo "=== tests ==="
  node tests/run.cjs
fi

echo "=== 2/3  clean release/ ==="
rm -rf release
mkdir -p release

echo "=== 3/3  pack single file ==="
node tools/pack.cjs . release/index.html

echo "=== build complete: release/index.html (open it directly, no server needed) ==="
