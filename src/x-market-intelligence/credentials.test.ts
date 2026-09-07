import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readXBearerTokenFile } from "./credentials.js";

describe("readXBearerTokenFile", () => {
  it("reads the value after a Bearer Token label without exposing it", async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), "x-key-"));
    const filePath = path.join(directory, "x-apikey");
    await fs.writeFile(filePath, "Consumer Key\nnot-used\nBearer Token\nAAAAsecret%2Fvalue\n");
    await fs.chmod(filePath, 0o600);

    expect(readXBearerTokenFile(filePath)).toBe("AAAAsecret%2Fvalue");
  });

  it.skipIf(process.platform === "win32")(
    "fails closed when the credential file is group-readable",
    async () => {
      const directory = await fs.mkdtemp(path.join(os.tmpdir(), "x-key-"));
      const filePath = path.join(directory, "x-apikey");
      await fs.writeFile(filePath, "X_API_BEARER_TOKEN=AAAAsecret");
      await fs.chmod(filePath, 0o640);

      expect(() => readXBearerTokenFile(filePath)).toThrow(/owner-only/);
    },
  );
});
