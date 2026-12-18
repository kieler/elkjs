#!/usr/bin/env bash
# Build and verify a release tarball without publishing it.
set -euo pipefail

if [[ $# -gt 3 ]]; then
  echo "Usage: $0 [ELK_CHECKOUT [RELEASE_TAG [NEW_OUTPUT_DIRECTORY]]]" >&2
  exit 1
fi

cd "$(dirname "$0")/.."
elk_dir=$(realpath "${1:-../elk}")
version=$(node -p "require('./package.json').version")
release_tag=${2:-$version}

for repo in "$PWD" "$elk_dir"; do
  status=$(git -C "$repo" status --porcelain --untracked-files=all --ignored)
  if [[ -n $status ]]; then
    echo "Use a fresh checkout for release packaging: $repo" >&2
    exit 1
  fi
done

if [[ $release_tag != "$version" ]]; then
  echo "Release tag must match the package version ($version)" >&2
  exit 1
fi
source=$(node scripts/resolve-release-source.cjs)
read -r elk_ref elk_commit <<< "$source"
elkjs_commit=$(git rev-parse HEAD)
if [[ $(git -C "$elk_dir" rev-parse HEAD) != "$elk_commit" ]]; then
  echo "Java ELK checkout must be at $elk_commit ($elk_ref)." >&2
  exit 1
fi

if [[ $# -eq 3 ]]; then
  output_dir=$(realpath -m "$3")
  mkdir "$output_dir"
else
  output_dir=$(mktemp -d "${TMPDIR:-/tmp}/elkjs-release.XXXXXX")
fi

echo "Building elkjs $version from Java ELK $elk_ref ($elk_commit)"
# Historical release checkouts may have tracked bundles. Start with empty outputs.
rm -rf -- lib
npm ci --ignore-scripts
./gradlew --no-daemon --max-workers=2 -Dorg.gradle.jvmargs=-Xmx2g "-PelkRepo=$elk_dir" releaseDependencies
npm run js
npm run wasm:entrypoints
npm test
npm run test:wasm

node scripts/write-build-info.cjs "$elkjs_commit" "$elk_commit" "$elk_ref"

npm pack --ignore-scripts --pack-destination "$output_dir"
mv "$output_dir/elkjs-$version.tgz" "$output_dir/elkjs.tgz"

# Check the package itself, including every generated lib file and the manifest.
unpacked=$(mktemp -d)
trap 'rm -rf -- "$unpacked"' EXIT
tar -xzf "$output_dir/elkjs.tgz" -C "$unpacked"
diff -r lib "$unpacked/package/lib"
cmp build-info.json "$unpacked/package/build-info.json"
cmp package.json "$unpacked/package/package.json"
node scripts/check-release-package.cjs "$unpacked/package"

(cd "$output_dir" && sha256sum elkjs.tgz > SHA256SUMS)

echo "Verified release package: $output_dir/elkjs.tgz"
