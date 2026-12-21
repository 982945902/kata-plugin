#!/bin/bash
# Build the standalone OMP tool from its upstream release. Newer Kata plugins
# use OMP's native backend and do not own the todo parameter schema.
set -euo pipefail
umask 077
here=$(cd "$(dirname "$0")" && pwd)
base=a10bd14ffc08253b4c58962be4c773cd5f781674
lib="$HOME/.local/lib/kata-omp"
mkdir -p "$lib/releases"
if [[ -e "$lib/current" && ! -L "$lib/current" ]]; then
  echo "Unmanaged installation at $lib/current" >&2
  exit 1
fi
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
git -C "$here/../.." archive "$base" | tar -xf - -C "$tmp"
cd "$tmp"
git apply "$here/kata-omp-2.12.1-cache-prefix.patch"
git apply "$here/kata-omp-2.12.1-todo-init.patch"
bun scripts/vendor-core.ts
KATA_TEST_JOBS=1 KATA_TEST_EXECUTABLE="$(command -v kata)" bun run test:files tests/omp-init.test.ts tests/tsp.test.ts tests/takeover.test.ts
release=$(mktemp -d "$lib/releases/2.12.1.XXXXXXXX")
cp plugins/oh-my-pi/*.ts plugins/oh-my-pi/package.json LICENSE "$release/"
ln -s "$release" "$release.next"
# Rename the link itself, including when current is a symlink to a directory.
bun -e 'require("node:fs").renameSync(process.argv[1], process.argv[2])' "$release.next" "$lib/current"
printf 'Installed %s/current/kata.ts -> %s\n' "$lib" "$release"
