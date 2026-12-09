import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const { scripts }: { scripts: Record<string, string> } =
    JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

describe.each(["dev", "start"])("npm run %s environment configuration", (script) => {
    it.each([
        { name: "loads PORT from .env", envFilePort: "4100", inheritedPort: undefined, expected: "4100" },
        { name: "prioritizes an existing PORT", envFilePort: "4100", inheritedPort: "4200", expected: "4200" },
        { name: "allows the .env file to be absent", envFilePort: undefined, inheritedPort: undefined, expected: "" },
    ])("$name", ({ envFilePort, inheritedPort, expected }) => {
        const directory = mkdtempSync(join(tmpdir(), "financial-control-test-"));
        try {
            if (envFilePort !== undefined) {
                writeFileSync(join(directory, ".env"), `PORT=${envFilePort}\n`);
            }

            const envFlags = scripts[script].split(/\s+/).filter((argument) => argument.startsWith("--env-file"));
            const result = spawnSync(process.execPath, [
                ...envFlags,
                "--eval",
                'process.stdout.write(process.env.PORT ?? "")',
            ], {
                cwd: directory,
                env: inheritedPort === undefined ? {} : { PORT: inheritedPort },
                encoding: "utf8",
                timeout: 5000,
            });

            expect(result.error).toBeUndefined();
            expect(result.status).toBe(0);
            expect(result.stdout).toBe(expected);
        } finally {
            rmSync(directory, { recursive: true, force: true });
        }
    });
});
