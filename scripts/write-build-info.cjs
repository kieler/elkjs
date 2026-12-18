// Record the sources, toolchain, inputs, and outputs of the release build.
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { readFileSync, readdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const sha256 = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const [elkjsCommit, elkCommit, elkRef] = process.argv.slice(2);
const build = JSON.parse(readFileSync('build/release-dependencies.json', 'utf8'));
const manifest = {
  schemaVersion: 1,
  sources: {
    elkjs: { repository: 'https://github.com/kieler/elkjs', commit: elkjsCommit },
    elk: { repository: 'https://github.com/eclipse-elk/elk', ref: elkRef, commit: elkCommit }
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
  outputs: Object.fromEntries(readdirSync('lib', { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => join(entry.parentPath, entry.name))
    .sort()
    .map(file => [file, sha256(file)]))
};
writeFileSync('build-info.json', JSON.stringify(manifest, null, 2) + '\n');
