import { describe, expect, test } from "bun:test";

type WorkerConfig = {
  assets?: { binding?: string };
  compatibility_date?: string;
  compatibility_flags?: string[];
  name?: string;
  secrets?: { required?: string[] };
};

async function readWorkerConfig() {
  const source = await Bun.file(new URL("../wrangler.jsonc", import.meta.url)).text();
  return Bun.JSONC.parse(source) as WorkerConfig;
}

describe("worker configuration", () => {
  test("keeps the required compatibility flags", async () => {
    const config = await readWorkerConfig();

    expect(config.compatibility_flags).toContain("global_fetch_strictly_public");
    expect(config.compatibility_flags).toContain("nodejs_compat");
  });

  test("names the Worker, its assets binding and its secrets", async () => {
    const config = await readWorkerConfig();

    expect(config.name).toBe("site-yoola");
    expect(config.assets?.binding).toBe("ASSETS");
    expect(config.secrets?.required).toEqual(["TUTURUUU_YOOLA_WORKSPACE_ID", "YOOLA_APP_SECRET"]);
  });
});
