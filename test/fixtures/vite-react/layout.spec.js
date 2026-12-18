import { expect, test } from "@playwright/test";

test("lays out a graph using the bundled Wasm runtime", async ({ page }) => {
  await page.addInitScript(() => {
    globalThis.TeaVM = {
      marker: "existing TeaVM runtime",
      wasmGC: {
        load() {
          throw new Error("elkjs used an unrelated TeaVM loader");
        },
      },
    };
  });

  const wasmResponse = page.waitForResponse(response => {
    const path = new URL(response.url()).pathname;
    return path.startsWith("/elk-wasm-preview/") && path.endsWith(".wasm");
  });
  await page.goto("./");
  const response = await wasmResponse;
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toContain("application/wasm");
  const output = page.locator("pre");
  await expect(output).toContainText('"children": 3');
  const layout = JSON.parse(await output.textContent());
  expect(layout.width).toBeGreaterThan(0);
  expect(layout.height).toBeGreaterThan(0);
  expect(await page.evaluate(() => globalThis.TeaVM.marker)).toBe("existing TeaVM runtime");
});

test("reports the loader requirement under a strict CSP", async ({ page }) => {
  await page.route("**/elk-wasm-preview/", async route => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: {
        ...response.headers(),
        "content-security-policy": "script-src 'self' 'wasm-unsafe-eval'",
      },
    });
  });
  await page.goto("./");
  await expect(page.locator("pre")).toContainText("requires dynamic JavaScript evaluation");
});
