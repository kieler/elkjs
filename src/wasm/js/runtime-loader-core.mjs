export function createLoadBridge({
  defaultLocateFile,
  resolveWasmLocation,
  runtimeModule,
}) {
  return async function loadBridge({ locateFile = defaultLocateFile } = {}) {
    if (typeof locateFile !== "function") {
      throw new TypeError("locateFile must be a function.");
    }
    const wasmLocation = resolveWasmLocation("elkjs-wasm.wasm", locateFile);
    try {
      // The TeaVM instance owns the layout algorithm registry.
      const loaded = await runtimeModule.wasmGC.load(wasmLocation, {});
      return loaded.exports;
    } catch (cause) {
      const hint = cause instanceof EvalError
        ? "The TeaVM loader requires dynamic JavaScript evaluation during startup."
        : "Check the asset location and WebAssembly GC support.";
      throw new Error(`Could not initialize elkjs/wasm from ${wasmLocation}. ${hint}`, { cause });
    }
  };
}
