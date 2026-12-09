import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

describe("API startup", () => {
    it.each(["", "abc", "0", "65536"])("rejects invalid PORT %j", (port) => {
        const result = spawnSync(process.execPath, [resolve("src/main.ts")], {
            env: { ...process.env, PORT: port },
            encoding: "utf8",
            timeout: 10000,
        });

        expect(result.error).toBeUndefined();
        expect(result.status).toBe(1);
        expect(result.stderr + result.stdout).toContain("PORT must be an integer between 1 and 65535");
    });
});

describe("development environment configuration", () => {
    let directory: string;
    let env: NodeJS.ProcessEnv;

    beforeEach(() => {
        directory = mkdtempSync(join(tmpdir(), "financial-control-test-"));
        const manifest: { scripts: { dev: string } } = JSON.parse(readFileSync(resolve("package.json"), "utf8"));
        const script = manifest.scripts.dev.replace("src/main.ts", JSON.stringify(resolve("src/main.ts")));
        writeFileSync(join(directory, "package.json"), JSON.stringify({ private: true, scripts: { dev: script } }));
        env = { ...process.env };
        delete env.PORT;
        delete env.HOST;
    });

    afterEach(() => {
        unlinkSync(join(directory, "package.json"));
        rmSync(join(directory, ".env"), { force: true });
        rmdirSync(directory);
    });

    it("loads PORT from .env", () => {
        writeFileSync(join(directory, ".env"), "PORT=invalid\n");
        const result = spawnSync("npm", ["run", "dev", "--silent"], {
            cwd: directory, env, encoding: "utf8", timeout: 10000,
        });

        expect(result.error).toBeUndefined();
        expect(result.status).toBe(1);
        expect(result.stdout + result.stderr).toContain("PORT must be an integer between 1 and 65535");
    });

    it("prioritizes environment variables over .env", () => {
        writeFileSync(join(directory, ".env"), "PORT=3000\nHOST=\n");
        env.PORT = "invalid";
        const result = spawnSync("npm", ["run", "dev", "--silent"], {
            cwd: directory, env, encoding: "utf8", timeout: 10000,
        });

        expect(result.error).toBeUndefined();
        expect(result.status).toBe(1);
        expect(result.stdout + result.stderr).toContain("PORT must be an integer between 1 and 65535");
    });

    it("continues to validate configuration when .env is absent", () => {
        env.PORT = "invalid";
        const result = spawnSync("npm", ["run", "dev", "--silent"], {
            cwd: directory, env, encoding: "utf8", timeout: 10000,
        });

        expect(result.error).toBeUndefined();
        expect(result.status).toBe(1);
        expect(result.stdout + result.stderr).toContain("PORT must be an integer between 1 and 65535");
    });
});
