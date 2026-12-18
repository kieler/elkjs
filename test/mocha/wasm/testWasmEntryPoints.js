/*******************************************************************************
 * Copyright (c) 2026 Kiel University and others.
 *
 * This program and the accompanying materials are made
 * available under the terms of the Eclipse Public License 2.0
 * which is available at https://www.eclipse.org/legal/epl-2.0/
 *
 * SPDX-License-Identifier: EPL-2.0
 *******************************************************************************/
var chai = require("chai");
var chaiAsPromised = require("chai-as-promised");
var fs = require("fs/promises");
var os = require("os");
var path = require("path");
chai.use(chaiAsPromised);
chai.should();

describe("Wasm entry points", function () {
  describe("direct wasm entry point", function () {
    it("should succeed.", async function () {
      const { createELK } = await import("elkjs/wasm");
      const elk = await createELK();
      const result = await elk.layout(JSON.parse(JSON.stringify(graph)));
      result.should.have.property("id", "root");
    });

    it("keeps identity bookkeeping off sealed nodes and the global object", async function () {
      const { createELK } = await import("elkjs/wasm");
      const elk = await createELK();
      const child = Object.seal({ id: "n", x: 0, y: 0, width: 10, height: 10 });
      const root = { id: "root", children: [child] };
      const counter = globalThis.__elkJsonIdentityCounter__;
      await elk.layout(root);
      root.should.not.have.own.property("__elkJsonIdentity__");
      chai.expect(globalThis.__elkJsonIdentityCounter__).to.equal(counter);
      child.x.should.be.greaterThan(0);
    });

    it("should retry when a previously missing asset becomes available.", async function () {
      const { createELK } = await import("elkjs/wasm");
      const tempDir = await fs.mkdtemp(
        path.join(os.tmpdir(), "elkjs-wasm-retry-")
      );
      try {
        const wasmPath = path.join(tempDir, "elkjs-wasm.wasm");
        const locateFile = () => wasmPath;

        await createELK({ locateFile }).should.be.rejectedWith(
          Error,
          "Could not initialize elkjs/wasm"
        );
        await fs.copyFile(
          path.join(__dirname, "../../../lib/wasm/elkjs-wasm.wasm"),
          wasmPath
        );

        const elk = await createELK({ locateFile });
        const result = await elk.layout(JSON.parse(JSON.stringify(graph)));
        result.should.have.property("id", "root");
      } finally {
        await fs.rm(tempDir, { recursive: true, force: true });
      }
    });

    it("should keep algorithm registration isolated per engine.", async function () {
      const { createELK } = await import("elkjs/wasm");
      const [layered, radial] = await Promise.all([
        createELK({ algorithms: ["layered"] }),
        createELK({ algorithms: ["radial"] }),
      ]);
      const layeredIds = (await layered.knownLayoutAlgorithms()).map(({ id }) => id);
      const radialIds = (await radial.knownLayoutAlgorithms()).map(({ id }) => id);
      layeredIds.should.include("org.eclipse.elk.layered");
      layeredIds.should.not.include("org.eclipse.elk.radial");
      radialIds.should.include("org.eclipse.elk.radial");
      radialIds.should.not.include("org.eclipse.elk.layered");
    });

    it("should resolve the asset once per engine.", async function () {
      const { createELK } = await import("elkjs/wasm");
      let calls = 0;
      const elk = await createELK({
        locateFile(name) {
          calls++;
          return path.join(__dirname, "../../../lib/wasm", name);
        },
      });
      await elk.layout(JSON.parse(JSON.stringify(graph)));
      calls.should.equal(1);
    });

    it("should reject worker options for the direct engine.", async function () {
      const { createELK } = await import("elkjs/wasm");
      await createELK({ workerUrl: "worker.js" }).should.be.rejectedWith(TypeError, "calling thread");
      await createELK({ workerFactory: () => {} }).should.be.rejectedWith(TypeError, "calling thread");
    });

    it("should reject non-file wasm locations in Node.", async function () {
      const { createELK } = await import("elkjs/wasm");
      await createELK({
        locateFile: () => "https://cdn.example.invalid/elkjs-wasm.wasm",
      }).should.be.rejectedWith(TypeError, "file: URL or filesystem path");
    });
  });
});

const graph = {
  id: "root",
  properties: { algorithm: "layered" },
  children: [
    { id: "n1", width: 30, height: 30 },
    { id: "n2", width: 30, height: 30 },
    { id: "n3", width: 30, height: 30 },
  ],
  edges: [
    { id: "e1", sources: ["n1"], targets: ["n2"] },
    { id: "e2", sources: ["n1"], targets: ["n3"] },
  ],
};
