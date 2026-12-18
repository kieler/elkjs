// Exercise the exports and Wasm assets from the unpacked npm package.
const { execFileSync } = require('node:child_process');

execFileSync(process.execPath, ['--input-type=module', '--eval', `
  import assert from 'node:assert/strict';
  import { createRequire } from 'node:module';
  import { createELK } from 'elkjs/wasm';

  const require = createRequire(import.meta.url);
  const ELK = require('elkjs');
  for (const name of ['main', 'elk-api', 'elk.bundled', 'elk-worker', 'elk-worker.min']) {
    const path = 'elkjs/lib/' + name;
    assert.equal(require.resolve(path), require.resolve(path + '.js'));
  }
  assert.throws(() => require('elkjs/wasm'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
  const { outputs, gradleClasspaths } = require('elkjs/build-info.json');
  const upstream = gradleClasspaths.upstreamClasslib;
  assert.equal(upstream.length, 1);
  assert.ok(upstream[0].component.startsWith('org.teavm:teavm-classlib:'));
  assert.match(upstream[0].sha256, /^[0-9a-f]{64}$/);
  assert.match(outputs['lib/wasm/elkjs-wasm.wasm'], /^[0-9a-f]{64}$/);
  assert.match(outputs['lib/wasm/elkjs-wasm.wasm-runtime.mjs'], /^[0-9a-f]{64}$/);
  assert.match(outputs['lib/wasm.d.mts'], /^[0-9a-f]{64}$/);
  const graph = {
    id: 'root',
    children: [{ id: 'test', width: 10, height: 10 }]
  };
  for (const elk of [new ELK(), await createELK()]) {
    const result = await elk.layout(structuredClone(graph));
    assert.ok(Number.isFinite(result.width), 'Packaged layout returned an invalid width');
    assert.equal(result.children[0].id, 'test');
  }
`], { cwd: process.argv[2], stdio: 'inherit' });
