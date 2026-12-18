import path from "node:path";
import { fileURLToPath } from "node:url";
import TeaVM from "@elkjs-wasm-runtime";
import { createLoadBridge } from "./runtime-loader-core.mjs";

function defaultLocateFile() {
  return new URL("./wasm/elkjs-wasm.wasm", import.meta.url);
}

function resolveWasmPath(name, locateFile = defaultLocateFile) {
  const resolved = locateFile(name);

  if (resolved instanceof URL) {
    if (resolved.protocol !== "file:") {
      throw new TypeError(
        `locateFile('${name}') must resolve to a file: URL or filesystem path in Node.`
      );
    }
    return fileURLToPath(resolved);
  }

  if (typeof resolved !== "string") {
    throw new TypeError(
      `locateFile('${name}') must return a string path or URL.`
    );
  }

  if (path.isAbsolute(resolved)) {
    return resolved;
  }

  if (resolved.startsWith("file:")) {
    return fileURLToPath(resolved);
  }

  if (/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(resolved)) {
    throw new TypeError(
      `locateFile('${name}') must resolve to a file: URL or filesystem path in Node.`
    );
  }

  return path.resolve(resolved);
}

export const loadBridge = createLoadBridge({
  defaultLocateFile,
  resolveWasmLocation: resolveWasmPath,
  runtimeModule: TeaVM,
});
