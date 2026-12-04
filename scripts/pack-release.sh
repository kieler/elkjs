#!/usr/bin/env bash
# Build and verify a release tarball without publishing it.
set -euo pipefail

if [[ $# != 3 ]]; then
  echo "Usage: $0 ELK_CHECKOUT RELEASE_TAG NEW_OUTPUT_DIRECTORY" >&2
  exit 1
fi

elk_dir=$(realpath "$1")
release_tag=$2
output_dir=$(realpath -m "$3")
cd "$(dirname "$0")/.."

for repo in "$PWD" "$elk_dir"; do
  status=$(git -C "$repo" status --porcelain --untracked-files=all --ignored)
  if [[ -n $status ]]; then
    echo "Use a fresh checkout for release packaging: $repo" >&2
    exit 1
  fi
done

elk_commit=$(<.github/elk-release-commit)
elkjs_commit=$(git rev-parse HEAD)
version=$(node -p "require('./package.json').version")
if [[ ! $elk_commit =~ ^[0-9a-f]{40}$ || $(git -C "$elk_dir" rev-parse HEAD) != "$elk_commit" ]]; then
  echo "Java ELK checkout must match .github/elk-release-commit" >&2
  exit 1
fi
if [[ $release_tag != "$version" ]]; then
  echo "Release tag must match the package version ($version)" >&2
  exit 1
fi

mkdir "$output_dir"
# Historical release checkouts may have tracked bundles. Start with empty outputs.
rm -rf -- lib
npm ci --ignore-scripts
./gradlew --no-daemon --max-workers=2 -Dorg.gradle.jvmargs=-Xmx2g "-PelkRepo=$elk_dir" releaseDependencies
npm run js
npm test

ELK_COMMIT=$elk_commit ELKJS_COMMIT=$elkjs_commit node <<'NODE'
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { readFileSync, readdirSync, writeFileSync } = require('node:fs');

const sha256 = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const build = JSON.parse(readFileSync('build/release-dependencies.json', 'utf8'));
const manifest = {
  schemaVersion: 1,
  sources: {
    elkjs: { repository: 'https://github.com/kieler/elkjs', commit: process.env.ELKJS_COMMIT },
    elk: { repository: 'https://github.com/eclipse-elk/elk', commit: process.env.ELK_COMMIT }
  },
  toolchain: {
    gradle: build.gradle,
    javaRuntime: build.javaRuntime,
    javaVendor: build.javaVendor,
    node: process.version,
    npm: execFileSync('npm', ['--version'], { encoding: 'utf8' }).trim(),
    platform: process.platform,
    arch: process.arch
  },
  inputs: {
    'package-lock.json': sha256('package-lock.json'),
    'gradle/wrapper/gradle-wrapper.jar': sha256('gradle/wrapper/gradle-wrapper.jar'),
    'gradle/wrapper/gradle-wrapper.properties': sha256('gradle/wrapper/gradle-wrapper.properties')
  },
  gradleClasspaths: build.classpaths,
  outputs: Object.fromEntries(readdirSync('lib').sort().map(file => [
    `lib/${file}`, sha256(`lib/${file}`)
  ]))
};
writeFileSync('build-info.json', JSON.stringify(manifest, null, 2) + '\n');
NODE

npm pack --ignore-scripts --pack-destination "$output_dir"
mv "$output_dir/elkjs-$version.tgz" "$output_dir/elkjs.tgz"

# Check the package itself, including every generated lib file and the manifest.
unpacked=$(mktemp -d)
trap 'rm -rf -- "$unpacked"' EXIT
tar -xzf "$output_dir/elkjs.tgz" -C "$unpacked"
diff -r lib "$unpacked/package/lib"
cmp build-info.json "$unpacked/package/build-info.json"
cmp package.json "$unpacked/package/package.json"
node - "$unpacked/package" <<'NODE'
const ELK = require(process.argv[2]);
new ELK().layout({ id: 'root', children: [{ id: 'test', width: 10, height: 10 }] })
  .then(graph => {
    if (!Number.isFinite(graph.width)) throw new Error('Packaged layout returned an invalid width');
  })
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
NODE

(cd "$output_dir" && sha256sum elkjs.tgz > SHA256SUMS)
