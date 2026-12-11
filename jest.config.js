/** @type {import('jest').Config} */
export default {
    testEnvironment: "node",
    roots: ["<rootDir>/src", "<rootDir>/test"],
    testMatch: ["**/*.spec.ts"],
    extensionsToTreatAsEsm: [".ts"],
    collectCoverageFrom: ["src/**/*.ts", "!src/generated/**"],
    transform: {
        "^.+\\.ts$": ["@swc/jest", { jsc: { parser: { syntax: "typescript" }, target: "es2022" } }],
    },
};
