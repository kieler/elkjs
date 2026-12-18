const DEFAULT_ALGORITHMS = [
  "layered",
  "stress",
  "mrtree",
  "radial",
  "force",
  "disco",
  "sporeOverlap",
  "sporeCompaction",
  "rectpacking",
];

export function createELKFactory(loadBridge) {
  class DirectELK {
    #bridge;

    constructor(bridge, defaultLayoutOptions) {
      this.#bridge = bridge;
      this.defaultLayoutOptions = defaultLayoutOptions;
    }

    async layout(
      graph,
      {
        layoutOptions = this.defaultLayoutOptions,
        logging = false,
        measureExecutionTime = false,
      } = {}
    ) {
      if (!graph) {
        throw new Error("Missing mandatory parameter 'graph'.");
      }

      const result = await this.dispatch({
        cmd: "layout",
        graph,
        layoutOptions,
        options: {
          logging,
          measureExecutionTime,
        },
      });

      return replaceGraph(graph, result);
    }

    knownLayoutAlgorithms() {
      return this.dispatch({ cmd: "algorithms" });
    }

    knownLayoutOptions() {
      return this.dispatch({ cmd: "options" });
    }

    knownLayoutCategories() {
      return this.dispatch({ cmd: "categories" });
    }

    // Retained for callers that use the same cleanup with either backend.
    terminateWorker() {}

    async dispatch(message) {
      const response = this.#bridge.dispatch(message);
      if (response.error) {
        throw toError(response.error);
      }
      return response.data;
    }
  }

  async function createELK({
    defaultLayoutOptions = {},
    algorithms = DEFAULT_ALGORITHMS,
    locateFile,
    workerUrl,
    workerFactory,
  } = {}) {
    if (workerUrl !== undefined || workerFactory !== undefined) {
      throw new TypeError("elkjs/wasm runs on the calling thread and does not accept workerUrl or workerFactory.");
    }
    const bridge = await loadBridge({ locateFile });
    const elk = new DirectELK(bridge, defaultLayoutOptions);
    await elk.dispatch({ cmd: "register", algorithms });
    return elk;
  }

  return { createELK };
}

function replaceGraph(target, source) {
  if (!source || target === source) {
    return source;
  }

  Object.keys(target).forEach((key) => {
    delete target[key];
  });
  Object.assign(target, source);
  return target;
}

function toError(payload) {
  const error = new Error(
    payload && payload.message ? payload.message : "ELK Wasm request failed."
  );
  if (payload && typeof payload === "object") {
    Object.keys(payload).forEach((key) => {
      error[key] = payload[key];
    });
  }
  return error;
}

export { DEFAULT_ALGORITHMS };
